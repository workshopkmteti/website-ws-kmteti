import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  markAllPresentAction,
  recordAttendanceAction,
  sendRefundAndCertificateAction,
  verifyPaymentAction,
} from "@/actions/admin";
import { createSupabaseQueryMock } from "../helpers/supabaseQueryMock";

const mockGetUser = vi.fn();
const mockStorageUpload = vi.fn();
const mockSendConfirmed = vi.fn();
const mockSendRejected = vi.fn();
const mockSendRefund = vi.fn();
const supabase = createSupabaseQueryMock();

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({ auth: { getUser: mockGetUser } })),
  createSupabaseAdminClient: vi.fn(() => ({
    from: supabase.from,
    storage: { from: () => ({ upload: mockStorageUpload }) },
  })),
}));

vi.mock("@/lib/sendgrid", () => ({
  sendRegistrationConfirmedEmail: (...args: unknown[]) => mockSendConfirmed(...args),
  sendPaymentRejectedEmail: (...args: unknown[]) => mockSendRejected(...args),
  sendTrainingCompletedEmail: (...args: unknown[]) => mockSendRefund(...args),
}));

vi.mock("@/lib/google", () => ({
  uploadMaterialToDrive: vi.fn(),
  exportBackupToSheets: vi.fn(),
  archiveBinaryFilesInDrive: vi.fn(),
}));

const PROGRAM_LABEL = "Pelatihan Genap - MatLab";

function seedAdminSession() {
  supabase.setTable("profiles", [{ role: "admin", email: "alya@ugm.ac.id", full_name: "Alya Putri" }]);
  supabase.setTable("registrations", [{ user_id: "peserta-1", program_title: PROGRAM_LABEL }]);
  supabase.setTable("programs", [
    { tag: "Pelatihan Genap", title: "MatLab", whatsapp_group_url: "https://chat.whatsapp.com/matlab" },
  ]);
}

describe("verifyPaymentAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    supabase.reset();
    mockGetUser.mockResolvedValue({ data: { user: { id: "admin-1" } }, error: null });
    mockSendConfirmed.mockResolvedValue({ ok: true });
    mockSendRejected.mockResolvedValue({ ok: true });
    seedAdminSession();
  });

  it("approves a payment and emails the program's WhatsApp group link", async () => {
    const result = await verifyPaymentAction("reg-1", "approved");

    expect(result).toEqual({ ok: true, data: { emailStatus: "sent" } });
    expect(supabase.callsFor("registrations", "update")[0].args[0]).toEqual({
      payment_status: "approved",
      rejection_reason: null,
    });
    expect(mockSendConfirmed).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "alya@ugm.ac.id",
        programTitle: PROGRAM_LABEL,
        whatsappGroupUrl: "https://chat.whatsapp.com/matlab",
      }),
    );
    expect(supabase.callsFor("email_logs", "insert")[0].args[0]).toMatchObject({
      registration_id: "reg-1",
      template: "registration_confirmed",
      status: "sent",
    });
  });

  it("skips the email and logs a failure when the program has no WhatsApp link", async () => {
    supabase.setTable("programs", [{ tag: "Pelatihan Genap", title: "MatLab", whatsapp_group_url: "" }]);

    const result = await verifyPaymentAction("reg-1", "approved");

    expect(result).toEqual({ ok: true, data: { emailStatus: "skipped" } });
    expect(mockSendConfirmed).not.toHaveBeenCalled();
    expect(supabase.callsFor("email_logs", "insert")[0].args[0]).toMatchObject({
      status: "failed",
      error_message: "Link grup WhatsApp program belum diisi.",
    });
  });

  it("still approves when the email provider fails and records the error", async () => {
    mockSendConfirmed.mockRejectedValue(new Error("SendGrid down"));

    const result = await verifyPaymentAction("reg-1", "approved");

    expect(result).toEqual({ ok: true, data: { emailStatus: "failed" } });
    expect(supabase.callsFor("email_logs", "insert")[0].args[0]).toMatchObject({
      status: "failed",
      error_message: "SendGrid down",
    });
  });

  it("requires a reason to reject a payment", async () => {
    const result = await verifyPaymentAction("reg-1", "rejected", "  ");

    expect(result).toEqual({ ok: false, error: "Alasan penolakan wajib diisi." });
    expect(supabase.callsFor("registrations", "update")).toHaveLength(0);
  });

  it("rejects a payment with a reason and notifies the participant", async () => {
    const result = await verifyPaymentAction("reg-1", "rejected", "Bukti transfer buram");

    expect(result).toEqual({ ok: true, data: { emailStatus: "sent" } });
    expect(supabase.callsFor("registrations", "update")[0].args[0]).toEqual({
      payment_status: "rejected",
      rejection_reason: "Bukti transfer buram",
    });
    expect(mockSendRejected).toHaveBeenCalledWith(
      expect.objectContaining({ to: "alya@ugm.ac.id", reason: "Bukti transfer buram" }),
    );
  });

  it("refuses non-admin callers", async () => {
    supabase.setTable("profiles", [{ role: "participant" }]);

    expect(await verifyPaymentAction("reg-1", "approved")).toEqual({ ok: false, error: "Forbidden" });
    expect(supabase.callsFor("registrations", "update")).toHaveLength(0);
  });
});

describe("attendance actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    supabase.reset();
    mockGetUser.mockResolvedValue({ data: { user: { id: "admin-1" } }, error: null });
    supabase.setTable("profiles", [{ role: "admin" }]);
  });

  it("upserts one attendance row per registration and session", async () => {
    const result = await recordAttendanceAction("reg-1", 3, true);

    expect(result.ok).toBe(true);
    expect(supabase.callsFor("attendance_records", "upsert")[0].args).toEqual([
      { registration_id: "reg-1", session_number: 3, present: true },
      { onConflict: "registration_id,session_number" },
    ]);
  });

  it("marks all six sessions present in one call", async () => {
    const result = await markAllPresentAction("reg-1");

    expect(result.ok).toBe(true);
    const [rows, options] = supabase.callsFor("attendance_records", "upsert")[0].args as [
      Array<{ session_number: number; present: boolean }>,
      { onConflict: string },
    ];
    expect(rows.map((row) => row.session_number)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(rows.every((row) => row.present)).toBe(true);
    expect(options).toEqual({ onConflict: "registration_id,session_number" });
  });
});

describe("sendRefundAndCertificateAction", () => {
  const VALID_PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);

  function refundForm(
    file: File | null = new File([VALID_PNG_BYTES], "bukti.png", { type: "image/png" }),
  ) {
    const formData = new FormData();
    formData.append("registrationId", "reg-1");
    if (file) formData.append("proof", file);
    return formData;
  }

  function seedRegistration(overrides: Record<string, unknown> = {}) {
    supabase.setTable("registrations", [
      {
        id: "reg-1",
        user_id: "peserta-1",
        program_title: PROGRAM_LABEL,
        refund_notified_at: null,
        profiles: { full_name: "Alya Putri", email: "alya@ugm.ac.id" },
        attendance_records: Array.from({ length: 5 }, () => ({ present: true })),
        final_projects: [{ id: "fp-1" }],
        ...overrides,
      },
    ]);
  }

  beforeEach(() => {
    vi.clearAllMocks();
    supabase.reset();
    process.env.NEXT_PUBLIC_APP_URL = "https://workshop.example.com";
    mockGetUser.mockResolvedValue({ data: { user: { id: "admin-1" } }, error: null });
    mockStorageUpload.mockResolvedValue({ error: null });
    mockSendRefund.mockResolvedValue({ ok: true });
    supabase.setTable("profiles", [{ role: "admin" }]);
    seedRegistration();
  });

  it("emails refund proof and certificate notice to an eligible participant", async () => {
    const result = await sendRefundAndCertificateAction(refundForm());

    expect(result).toEqual({ ok: true });
    expect(mockStorageUpload).toHaveBeenCalled();
    expect(mockSendRefund).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "alya@ugm.ac.id",
        refundProofContentType: "image/png",
        certificateUrl: "https://workshop.example.com/certificate",
      }),
    );
    const update = supabase.callsFor("registrations", "update")[0].args[0] as Record<string, unknown>;
    expect(update.refund_proof_path).toEqual(expect.stringContaining("reg-1/"));
    expect(update.refund_notified_at).toEqual(expect.any(String));
    expect(supabase.callsFor("email_logs", "insert")[0].args[0]).toMatchObject({
      template: "refund_and_certificate",
      status: "sent",
    });
  });

  it("refuses participants who do not meet the certificate requirements", async () => {
    seedRegistration({ final_projects: [] });

    const result = await sendRefundAndCertificateAction(refundForm());

    expect(result).toEqual({ ok: false, error: "Peserta belum memenuhi syarat sertifikat." });
    expect(mockSendRefund).not.toHaveBeenCalled();
  });

  it("does not send the same notification twice", async () => {
    seedRegistration({ refund_notified_at: "2026-06-01T00:00:00Z" });

    const result = await sendRefundAndCertificateAction(refundForm());

    expect(result).toEqual({ ok: false, error: "Notifikasi pengembalian sudah dikirim." });
    expect(mockSendRefund).not.toHaveBeenCalled();
  });

  it("requires an image proof of at most 1 MB", async () => {
    const pdf = new File(["x"], "bukti.pdf", { type: "application/pdf" });
    expect((await sendRefundAndCertificateAction(refundForm(pdf))).ok).toBe(false);

    const large = new File([VALID_PNG_BYTES], "bukti.png", { type: "image/png" });
    Object.defineProperty(large, "size", { value: 1024 * 1024 + 1 });
    expect(await sendRefundAndCertificateAction(refundForm(large))).toEqual({
      ok: false,
      error: "Ukuran bukti pengembalian maksimal 1 MB.",
    });

    expect((await sendRefundAndCertificateAction(refundForm(null))).ok).toBe(false);
    expect(mockSendRefund).not.toHaveBeenCalled();
  });

  it("rejects refund proof with invalid or mismatched magic bytes", async () => {
    const spoofed = new File(["not-a-png"], "bukti.png", { type: "image/png" });
    const res1 = await sendRefundAndCertificateAction(refundForm(spoofed));
    expect(res1.ok).toBe(false);
    expect(mockStorageUpload).not.toHaveBeenCalled();
    expect(mockSendRefund).not.toHaveBeenCalled();

    const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
    const mismatched = new File([jpegBytes], "bukti.png", { type: "image/png" });
    const res2 = await sendRefundAndCertificateAction(refundForm(mismatched));
    expect(res2.ok).toBe(false);
    expect(mockStorageUpload).not.toHaveBeenCalled();
  });

  it("does not mark the notification as sent when the email fails", async () => {
    mockSendRefund.mockRejectedValue(new Error("SendGrid down"));

    const result = await sendRefundAndCertificateAction(refundForm());

    expect(result).toEqual({ ok: false, error: "Email gagal terkirim: SendGrid down" });
    expect(supabase.callsFor("registrations", "update")).toHaveLength(0);
    expect(supabase.callsFor("email_logs", "insert")[0].args[0]).toMatchObject({ status: "failed" });
  });
});
