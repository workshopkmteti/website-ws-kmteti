"use server";

import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { RATE_LIMIT_ERROR_MESSAGE, checkRateLimit } from "@/lib/rateLimit";
import { programLabel } from "@/features/programs/label";
import { hasMatchingImageSignature } from "@/utils/imageSignature";
import type { ActionResult } from "@/types/backend";

const MAX_PROOF_SIZE_BYTES = 1024 * 1024;
const MAX_PROGRAMS_PER_SUBMISSION = 5;
const ALLOWED_PROOF_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

async function rollbackUploadedProof(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  storagePath: string,
): Promise<void> {
  try {
    const { error } = await supabase.storage.from("commitment_proofs").remove([storagePath]);
    if (!error) return;
  } catch {
    // Fall through to admin client if storage delete policy disallows user deletion.
  }

  try {
    const admin = createSupabaseAdminClient();
    await admin.storage.from("commitment_proofs").remove([storagePath]);
  } catch {
    // Best-effort cleanup so the primary insert error is preserved.
  }
}

export async function submitRegistrationAction(
  formData: FormData,
): Promise<ActionResult<{ registrationId?: string }>> {
  const coursesRaw = String(formData.get("courses") ?? "").trim();
  const proof = formData.get("proof");

  const courses = Array.from(
    new Set(
      coursesRaw
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean),
    ),
  );

  if (courses.length === 0) {
    return { ok: false, error: "Pilih minimal satu program." };
  }

  if (courses.length > MAX_PROGRAMS_PER_SUBMISSION) {
    return {
      ok: false,
      error: `Maksimal ${MAX_PROGRAMS_PER_SUBMISSION} program dalam satu pendaftaran.`,
    };
  }

  if (!(proof instanceof File) || proof.size === 0) {
    return { ok: false, error: "Bukti commitment fee wajib diunggah." };
  }

  if (proof.size > MAX_PROOF_SIZE_BYTES) {
    return { ok: false, error: "Ukuran file maksimal 1 MB." };
  }

  if (!ALLOWED_PROOF_TYPES.has(proof.type)) {
    return { ok: false, error: "Bukti pembayaran harus berupa gambar JPG, PNG, atau WebP." };
  }

  const proofBytes = new Uint8Array(await proof.arrayBuffer());
  if (!hasMatchingImageSignature(proofBytes, proof.type)) {
    return {
      ok: false,
      error: "Isi file tidak sesuai dengan format gambar JPG, PNG, atau WebP.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: "Unauthorized" };
  }

  const allowed = await checkRateLimit({
    action: "registration",
    max: 10,
    windowSeconds: 3600,
    userId: user.id,
  });
  if (!allowed) {
    return { ok: false, error: RATE_LIMIT_ERROR_MESSAGE };
  }

  const { data: openPrograms, error: programsError } = await supabase
    .from("programs")
    .select("tag, title")
    .eq("is_open", true);

  if (programsError) {
    return { ok: false, error: programsError.message };
  }

  const validProgramLabels = new Set(
    (openPrograms ?? []).map((program) =>
      programLabel({ tag: String(program.tag ?? ""), title: String(program.title ?? "") }),
    ),
  );

  if (courses.some((course) => !validProgramLabels.has(course))) {
    return { ok: false, error: "Program yang dipilih tidak tersedia atau sudah ditutup." };
  }

  const safeName = proof.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${user.id}/${Date.now()}-${safeName}`;
  const { error: uploadError } = await supabase.storage
    .from("commitment_proofs")
    .upload(storagePath, proof, { contentType: proof.type, upsert: false });

  if (uploadError) {
    return { ok: false, error: uploadError.message };
  }

  const rows = courses.map((programTitle) => ({
    user_id: user.id,
    program_title: programTitle,
    proof_path: storagePath,
    payment_status: "pending",
  }));

  const { error: insertError } = await supabase.from("registrations").insert(rows);

  if (insertError) {
    await rollbackUploadedProof(supabase, storagePath);
    if (insertError.code === "23505") {
      return { ok: false, error: "Anda sudah mendaftar untuk program ini" };
    }
    return { ok: false, error: insertError.message };
  }

  return { ok: true, data: {} };
}
