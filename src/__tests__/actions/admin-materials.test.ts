import { beforeEach, describe, expect, it, vi } from "vitest";
import { uploadMaterialAction } from "@/actions/admin";
import { createSupabaseQueryMock } from "../helpers/supabaseQueryMock";

const mockGetUser = vi.fn();
const mockUploadToDrive = vi.fn();
const supabase = createSupabaseQueryMock();

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({ auth: { getUser: mockGetUser } })),
  createSupabaseAdminClient: vi.fn(() => ({ from: supabase.from })),
}));

vi.mock("@/lib/sendgrid", () => ({
  sendRegistrationConfirmedEmail: vi.fn(),
  sendPaymentRejectedEmail: vi.fn(),
  sendTrainingCompletedEmail: vi.fn(),
}));

vi.mock("@/lib/google", () => ({
  uploadMaterialToDrive: (...args: unknown[]) => mockUploadToDrive(...args),
  exportBackupToSheets: vi.fn(),
  archiveBinaryFilesInDrive: vi.fn(),
}));

function materialForm(fields: Record<string, string | File> = {}) {
  const formData = new FormData();
  const values = {
    title: "Sesi 1: Pengenalan",
    programTitle: "Pelatihan Genap - MatLab",
    sessionNumber: "1",
    meetUrl: "https://meet.google.com/abc-defg-hij",
    ...fields,
  };
  Object.entries(values).forEach(([key, value]) => formData.append(key, value));
  return formData;
}

describe("uploadMaterialAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    supabase.reset();
    mockGetUser.mockResolvedValue({ data: { user: { id: "admin-1" } }, error: null });
    mockUploadToDrive.mockResolvedValue({ fileId: "drive-1", webViewLink: "https://drive.google.com/file/d/drive-1" });
    supabase.setTable("profiles", [{ role: "admin" }]);
  });

  it("saves a Meet link for a session without uploading a file", async () => {
    const result = await uploadMaterialAction(materialForm());

    expect(result.ok).toBe(true);
    expect(mockUploadToDrive).not.toHaveBeenCalled();
    expect(supabase.callsFor("materials", "insert")[0].args[0]).toMatchObject({
      program_title: "Pelatihan Genap - MatLab",
      session_number: 1,
      meet_url: "https://meet.google.com/abc-defg-hij",
      drive_file_id: "",
      file_size_bytes: 0,
    });
  });

  it("uploads the file to Drive and stores its link", async () => {
    const file = new File(["slides"], "sesi1.pdf", { type: "application/pdf" });

    const result = await uploadMaterialAction(materialForm({ file }));

    expect(result.ok).toBe(true);
    expect(supabase.callsFor("materials", "insert")[0].args[0]).toMatchObject({
      drive_file_id: "drive-1",
      drive_url: "https://drive.google.com/file/d/drive-1",
    });
  });

  it("requires a program and a valid session number", async () => {
    expect(await uploadMaterialAction(materialForm({ programTitle: "" }))).toEqual({
      ok: false,
      error: "Program wajib dipilih.",
    });
    expect(await uploadMaterialAction(materialForm({ sessionNumber: "7" }))).toEqual({
      ok: false,
      error: "Nomor sesi harus 1 sampai 6.",
    });
  });

  it("requires either a Meet link or a file", async () => {
    expect(await uploadMaterialAction(materialForm({ meetUrl: "" }))).toEqual({
      ok: false,
      error: "Isi link Google Meet atau unggah file materi.",
    });
  });

  it("only accepts Google Meet links", async () => {
    expect(await uploadMaterialAction(materialForm({ meetUrl: "https://example.com/room" }))).toEqual({
      ok: false,
      error: "Gunakan link Google Meet yang valid.",
    });
  });

  it("rejects material files larger than 20 MB", async () => {
    const huge = new File(["x"], "slides.pdf", { type: "application/pdf" });
    Object.defineProperty(huge, "size", { value: 20 * 1024 * 1024 + 1 });

    expect(await uploadMaterialAction(materialForm({ file: huge }))).toEqual({
      ok: false,
      error: "Ukuran file materi maksimal 20 MB.",
    });
    expect(mockUploadToDrive).not.toHaveBeenCalled();
  });
});
