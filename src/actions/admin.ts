"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  sendPaymentRejectedEmail,
  sendRegistrationConfirmedEmail,
  sendTrainingCompletedEmail,
} from "@/lib/sendgrid";
import {
  archiveBinaryFilesInDrive,
  exportBackupToSheets,
  uploadMaterialToDrive,
} from "@/lib/google";
import {
  TOTAL_SESSIONS,
  countAbsences,
  isCertificateEligible,
  isValidMaterialFileSize,
  isValidMeetUrl,
} from "@/features/lms/eligibility";
import { programLabel } from "@/features/programs/label";
import { hasMatchingImageSignature } from "@/utils/imageSignature";
import { unwrapRelation } from "@/utils/relation";
import {
  downloadBackupProof,
  groupBackupFilesByProgram,
  readBackupData,
  readProofPaths,
  spreadsheetLink,
  type ProofPaths,
} from "@/lib/queries/admin-backup";
import { isBackupDeleteTarget, type BackupDeleteTarget, type BackupOperationStatus } from "@/features/admin/backup";
import type { ActionResult, PaymentApprovalStatus } from "@/types/backend";

type EmailTemplate = "registration_confirmed" | "payment_rejected" | "refund_and_certificate";
type EmailStatus = "sent" | "failed" | "skipped";

const MAX_REFUND_PROOF_SIZE_BYTES = 1024 * 1024;
const ALLOWED_REFUND_PROOF_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ATTENDANCE_CONFLICT_TARGET = "registration_id,session_number";

type AdminClient = ReturnType<typeof createSupabaseAdminClient>;

async function logEmail(
  admin: AdminClient,
  entry: {
    registrationId: string;
    recipientEmail: string;
    template: EmailTemplate;
    status: "sent" | "failed";
    errorMessage?: string;
  },
): Promise<void> {
  await admin.from("email_logs").insert({
    registration_id: entry.registrationId,
    recipient_email: entry.recipientEmail,
    template: entry.template,
    status: entry.status,
    error_message: entry.errorMessage ?? null,
  });
}

async function deliverLoggedEmail(
  admin: AdminClient,
  entry: { registrationId: string; recipientEmail: string; template: EmailTemplate },
  send: () => Promise<unknown>,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await send();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Pengiriman email gagal.";
    await logEmail(admin, { ...entry, status: "failed", errorMessage: message });
    return { ok: false, error: message };
  }

  await logEmail(admin, { ...entry, status: "sent" });
  return { ok: true };
}

async function findProgramByLabel(admin: AdminClient, label: string) {
  const { data: programs } = await admin.from("programs").select("tag, title, whatsapp_group_url");
  return programs?.find((program) => programLabel(program) === label) ?? null;
}

export async function verifyPaymentAction(
  registrationId: string,
  status: PaymentApprovalStatus,
  rejectionReason?: string,
): Promise<ActionResult<{ emailStatus: EmailStatus }>> {
  const gate = await requireAdmin();
  if ("error" in gate) return { ok: false, error: gate.error };

  const reason = rejectionReason?.trim() ?? "";
  if (status === "rejected" && !reason) {
    return { ok: false, error: "Alasan penolakan wajib diisi." };
  }

  const admin = createSupabaseAdminClient();
  const { data: registration, error } = await admin
    .from("registrations")
    .update({ payment_status: status, rejection_reason: status === "rejected" ? reason : null })
    .eq("id", registrationId)
    .select("user_id, program_title")
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

  if (status === "pending" || !registration?.user_id) {
    return { ok: true, data: { emailStatus: "skipped" } };
  }

  const { data: participant } = await admin
    .from("profiles")
    .select("email, full_name")
    .eq("id", registration.user_id)
    .single();

  if (!participant?.email) {
    return { ok: true, data: { emailStatus: "skipped" } };
  }

  const participantName = participant.full_name || "Peserta";
  const programTitle = registration.program_title || "Workshop KMTETI";
  const logEntry = {
    registrationId,
    recipientEmail: participant.email,
    template: status === "approved" ? ("registration_confirmed" as const) : ("payment_rejected" as const),
  };

  if (status === "rejected") {
    const delivery = await deliverLoggedEmail(admin, logEntry, () =>
      sendPaymentRejectedEmail({ to: participant.email, participantName, programTitle, reason }),
    );
    return { ok: true, data: { emailStatus: delivery.ok ? "sent" : "failed" } };
  }

  const program = await findProgramByLabel(admin, registration.program_title);
  const whatsappGroupUrl = program?.whatsapp_group_url?.trim();
  if (!whatsappGroupUrl) {
    await logEmail(admin, {
      ...logEntry,
      status: "failed",
      errorMessage: "Link grup WhatsApp program belum diisi.",
    });
    return { ok: true, data: { emailStatus: "skipped" } };
  }

  const delivery = await deliverLoggedEmail(admin, logEntry, () =>
    sendRegistrationConfirmedEmail({
      to: participant.email,
      participantName,
      programTitle,
      whatsappGroupUrl,
    }),
  );
  return { ok: true, data: { emailStatus: delivery.ok ? "sent" : "failed" } };
}

export async function recordAttendanceAction(
  registrationId: string,
  sessionNumber: number,
  present: boolean,
): Promise<ActionResult> {
  const gate = await requireAdmin();
  if ("error" in gate) return { ok: false, error: gate.error };

  if (sessionNumber < 1 || sessionNumber > TOTAL_SESSIONS) {
    return { ok: false, error: `Nomor sesi harus 1 sampai ${TOTAL_SESSIONS}.` };
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("attendance_records")
    .upsert(
      { registration_id: registrationId, session_number: sessionNumber, present },
      { onConflict: ATTENDANCE_CONFLICT_TARGET },
    );

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function markAllPresentAction(registrationId: string): Promise<ActionResult> {
  const gate = await requireAdmin();
  if ("error" in gate) return { ok: false, error: gate.error };

  const admin = createSupabaseAdminClient();
  const rows = Array.from({ length: TOTAL_SESSIONS }, (_, index) => ({
    registration_id: registrationId,
    session_number: index + 1,
    present: true,
  }));
  const { error } = await admin
    .from("attendance_records")
    .upsert(rows, { onConflict: ATTENDANCE_CONFLICT_TARGET });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function sendRefundAndCertificateAction(formData: FormData): Promise<ActionResult> {
  const gate = await requireAdmin();
  if ("error" in gate) return { ok: false, error: gate.error };

  const registrationId = String(formData.get("registrationId") ?? "").trim();
  const proof = formData.get("proof");

  if (!registrationId) {
    return { ok: false, error: "Pendaftaran tidak ditemukan." };
  }
  if (!(proof instanceof File) || proof.size === 0) {
    return { ok: false, error: "Bukti pengembalian commitment fee wajib diunggah." };
  }
  if (proof.size > MAX_REFUND_PROOF_SIZE_BYTES) {
    return { ok: false, error: "Ukuran bukti pengembalian maksimal 1 MB." };
  }
  if (!ALLOWED_REFUND_PROOF_TYPES.has(proof.type)) {
    return { ok: false, error: "Bukti pengembalian harus berupa gambar JPG, PNG, atau WebP." };
  }

  const rawProofBytes = new Uint8Array(await proof.arrayBuffer());
  if (!hasMatchingImageSignature(rawProofBytes, proof.type)) {
    return {
      ok: false,
      error: "Isi bukti pengembalian tidak sesuai dengan format gambar JPG, PNG, atau WebP.",
    };
  }

  const admin = createSupabaseAdminClient();
  const { data: registration } = await admin
    .from("registrations")
    .select(
      "id, program_title, refund_notified_at, profiles(full_name, email), attendance_records(present), final_projects(id)",
    )
    .eq("id", registrationId)
    .single();

  if (!registration) {
    return { ok: false, error: "Pendaftaran tidak ditemukan." };
  }

  const participant = unwrapRelation(registration.profiles) as { full_name?: string; email?: string } | null;
  const finalProjectSubmitted = (registration.final_projects ?? []).length > 0;
  if (!isCertificateEligible(finalProjectSubmitted, countAbsences(registration.attendance_records))) {
    return { ok: false, error: "Peserta belum memenuhi syarat sertifikat." };
  }
  if (registration.refund_notified_at) {
    return { ok: false, error: "Notifikasi pengembalian sudah dikirim." };
  }
  if (!participant?.email) {
    return { ok: false, error: "Email peserta tidak ditemukan." };
  }

  const safeName = proof.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${registrationId}/${Date.now()}-${safeName}`;
  const proofBytes = Buffer.from(rawProofBytes);
  const { error: uploadError } = await admin.storage
    .from("refund_proofs")
    .upload(storagePath, proofBytes, { contentType: proof.type, upsert: false });

  if (uploadError) {
    return { ok: false, error: uploadError.message };
  }

  const delivery = await deliverLoggedEmail(
    admin,
    { registrationId, recipientEmail: participant.email, template: "refund_and_certificate" },
    () =>
      sendTrainingCompletedEmail({
        to: participant.email as string,
        participantName: participant.full_name || "Peserta",
        programTitle: registration.program_title,
        refundProofBase64: proofBytes.toString("base64"),
        refundProofFilename: proof.name,
        refundProofContentType: proof.type,
        certificateUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/certificate`,
      }),
  );

  if (!delivery.ok) {
    return { ok: false, error: `Email gagal terkirim: ${delivery.error}` };
  }

  const { error: updateError } = await admin
    .from("registrations")
    .update({ refund_proof_path: storagePath, refund_notified_at: new Date().toISOString() })
    .eq("id", registrationId);

  if (updateError) {
    return { ok: false, error: updateError.message };
  }

  return { ok: true };
}

export async function uploadMaterialAction(formData: FormData): Promise<ActionResult> {
  const gate = await requireAdmin();
  if ("error" in gate) return { ok: false, error: gate.error };

  const title = String(formData.get("title") ?? "").trim();
  const meetUrl = String(formData.get("meetUrl") ?? "").trim();
  const programTitle = String(formData.get("programTitle") ?? "").trim();
  const sessionNumber = Number(formData.get("sessionNumber"));
  const rawFile = formData.get("file");
  const file = rawFile instanceof File && rawFile.size > 0 ? rawFile : null;

  if (!title) {
    return { ok: false, error: "Judul materi wajib diisi." };
  }
  if (!programTitle) {
    return { ok: false, error: "Program wajib dipilih." };
  }
  if (!Number.isInteger(sessionNumber) || sessionNumber < 1 || sessionNumber > TOTAL_SESSIONS) {
    return { ok: false, error: `Nomor sesi harus 1 sampai ${TOTAL_SESSIONS}.` };
  }
  if (!meetUrl && !file) {
    return { ok: false, error: "Isi link Google Meet atau unggah file materi." };
  }
  if (meetUrl && !isValidMeetUrl(meetUrl)) {
    return { ok: false, error: "Gunakan link Google Meet yang valid." };
  }
  if (file && !isValidMaterialFileSize(file.size)) {
    return { ok: false, error: "Ukuran file materi maksimal 20 MB." };
  }

  const uploaded = file
    ? await uploadMaterialToDrive({
        filename: file.name,
        mimeType: file.type || "application/octet-stream",
        buffer: Buffer.from(await file.arrayBuffer()),
      })
    : null;

  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("materials").insert({
    program_title: programTitle,
    session_number: sessionNumber,
    title,
    meet_url: meetUrl,
    drive_file_id: uploaded?.fileId ?? "",
    drive_url: uploaded?.webViewLink ?? "",
    file_size_bytes: file?.size ?? 0,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

type BackupOperationMetadata = {
  spreadsheetUrl?: string;
  spreadsheetId?: string;
  movedCount?: number;
  uploadedCount?: number;
  proofs?: ProofPaths;
};

type BackupOperation = {
  id: string;
  created_at: string;
  started_at: string;
  status: BackupOperationStatus;
  metadata: BackupOperationMetadata;
};

async function updateBackupOperation(
  admin: AdminClient,
  operation: BackupOperation,
  values: { status?: BackupOperationStatus; completed_at?: string; metadata?: BackupOperationMetadata },
) {
  const { error } = await admin.from("admin_logs")
    .update(values)
    .eq("id", operation.id)
    .eq("started_at", operation.started_at)
    .eq("status", "running")
    .select("id")
    .single();
  if (error) throw new Error(error.message);
}

async function runAuditedOperation(
  idempotencyKey: string,
  action: "backup" | "delete",
  target: BackupDeleteTarget | "all",
  execute?: (admin: AdminClient, operation: BackupOperation) => Promise<BackupOperationMetadata>,
): Promise<ActionResult<BackupOperationMetadata>> {
  if (typeof idempotencyKey !== "string" || !idempotencyKey.trim() || idempotencyKey.length > 128) {
    return { ok: false, error: "Kunci operasi tidak valid." };
  }

  const gate = await requireAdmin();
  if ("error" in gate) return { ok: false, error: gate.error };

  const admin = createSupabaseAdminClient();
  const failure = action === "backup" ? "Backup gagal." : "Penghapusan gagal.";
  const { data, error } = await admin.rpc("begin_admin_backup_operation", {
    p_key: idempotencyKey,
    p_actor: gate.userId,
    p_action: action,
    p_target: target,
  });
  if (error || !data) return { ok: false, error: error?.code === "P0001" ? error.message : failure };

  const operation = data as BackupOperation;
  if (operation.status === "succeeded" || operation.status === "legacy") {
    revalidatePath("/admin");
    return { ok: true, data: { spreadsheetUrl: spreadsheetLink(operation.metadata) ?? undefined } };
  }
  if (!execute) return { ok: false, error: failure };

  try {
    const metadata = await execute(admin, operation);
    await updateBackupOperation(admin, operation, { status: "succeeded", metadata, completed_at: new Date().toISOString() });
    revalidatePath("/admin");
    return { ok: true, data: metadata };
  } catch {
    try {
      await updateBackupOperation(admin, operation, { status: "failed", completed_at: new Date().toISOString() });
    } catch {
      return { ok: false, error: `${failure} Status operasi tidak dapat diperbarui.` };
    }
    revalidatePath("/admin");
    return { ok: false, error: failure };
  }
}

export async function runManualBackupAction(
  idempotencyKey: string,
): Promise<ActionResult<{ spreadsheetUrl?: string }>> {
  const result = await runAuditedOperation(idempotencyKey, "backup", "all", async (admin, operation) => {
    const [{ tabs, materials, registrations }, proofs] = await Promise.all([
      readBackupData(admin),
      readProofPaths(admin),
    ]);
    const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date(operation.created_at));
    const archive = await archiveBinaryFilesInDrive({
      date,
      programs: groupBackupFilesByProgram({ materials, registrations, proofs }),
      loadProof: (bucket, path) => downloadBackupProof(admin, bucket, path),
    });
    const sheet = await exportBackupToSheets({
      backupId: operation.id,
      title: `Workshop-KMTETI-Backup-${date}`,
      tabs,
    });
    return { ...sheet, ...archive };
  });

  return result.ok ? { ok: true, data: { spreadsheetUrl: result.data?.spreadsheetUrl } } : result;
}

async function deleteProofObjects(admin: AdminClient, operation: BackupOperation) {
  const proofs = operation.metadata.proofs ?? await readProofPaths(admin);
  if (!operation.metadata.proofs) await updateBackupOperation(admin, operation, { metadata: { proofs } });

  for (const bucket of ["commitment_proofs", "refund_proofs"] as const) {
    const paths = proofs[bucket];
    for (let offset = 0; offset < paths.length; offset += 500) {
      const { error } = await admin.storage.from(bucket).remove(paths.slice(offset, offset + 500));
      if (error) throw new Error(error.message);
    }
  }
  return {};
}

export async function deleteDataByTypeAction(
  target: BackupDeleteTarget,
  idempotencyKey: string,
): Promise<ActionResult> {
  if (!isBackupDeleteTarget(target)) return { ok: false, error: "Jenis data tidak valid." };

  const result = await runAuditedOperation(
    idempotencyKey, "delete", target, target === "payment_proofs" ? deleteProofObjects : undefined,
  );
  return result.ok ? { ok: true } : result;
}

export async function recordGradeAction(
  submissionId: string,
  grade: number,
  feedback?: string,
): Promise<ActionResult> {
  const gate = await requireAdmin();
  if ("error" in gate) return { ok: false, error: gate.error };

  if (typeof submissionId !== "string" || !submissionId || !Number.isFinite(grade)
    || (feedback !== undefined && typeof feedback !== "string")) {
    return { ok: false, error: "Data penilaian tidak valid." };
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.from("assignment_submissions")
    .update({
      grade,
      feedback: feedback?.trim() || null,
      graded_at: new Date().toISOString(),
      graded_by: gate.userId,
    })
    .eq("id", submissionId)
    .select("assignment_id")
    .maybeSingle();

  if (error || !data) return { ok: false, error: "Nilai penugasan gagal disimpan." };

  revalidatePath(`/assignment/${data.assignment_id}`);
  return { ok: true };
}
