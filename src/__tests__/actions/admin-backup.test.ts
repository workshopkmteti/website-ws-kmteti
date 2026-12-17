import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteDataByTypeAction, runManualBackupAction } from "@/actions/admin";
import { createSupabaseQueryMock } from "@/__tests__/helpers/supabaseQueryMock";

const query = createSupabaseQueryMock();
const rpc = vi.fn();
const storageFrom = vi.fn();
const exportSheets = vi.fn();
const archiveDrive = vi.fn();
const revalidatePath = vi.fn();
const programLabel = "Pelatihan Genap - MatLab";
const adminLog = {
  id: "backup-log",
  created_at: "2026-12-17T01:00:00Z",
  started_at: "2026-12-17T01:00:00Z",
  metadata: {},
  status: "running",
};

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: "admin-1" } }, error: null }) },
  }),
  createSupabaseAdminClient: () => ({ from: query.from, rpc, storage: { from: storageFrom } }),
}));
vi.mock("@/lib/google", () => ({
  exportBackupToSheets: (...args: unknown[]) => exportSheets(...args),
  archiveBinaryFilesInDrive: (...args: unknown[]) => archiveDrive(...args),
}));
vi.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));

beforeEach(() => {
  vi.resetAllMocks();
  query.reset();
  query.setTable("profiles", [{ role: "admin" }]);
  query.setTable("registrations", [{ id: "reg-1", program_title: programLabel, proof_path: "payment.png", profiles: { email: "student@ugm.ac.id" } }]);
  query.setTable("attendance_records", [{ id: "attendance-1", is_present: false }]);
  query.setTable("final_projects", [{ id: "project-1" }]);
  query.setTable("materials", [{ id: "material-1", drive_file_id: "file-1", program_title: programLabel }]);
  query.setTable("email_logs", [{ id: "email-1", status: "sent" }]);
  rpc.mockResolvedValue({ data: adminLog, error: null });
  storageFrom.mockReturnValue({ list: vi.fn().mockResolvedValue({ data: [], error: null }) });
  exportSheets.mockResolvedValue({ spreadsheetId: "sheet-1", spreadsheetUrl: "https://docs.google.com/spreadsheets/d/sheet-1" });
  archiveDrive.mockResolvedValue({ movedCount: 1, uploadedCount: 1 });
});

describe("admin backup actions", () => {
  it("exports the five entities and archives material and both proof buckets before marking backup successful", async () => {
    const list = vi.fn().mockResolvedValue({ data: [{ name: "payment.png", id: "proof-1" }], error: null });
    storageFrom.mockReturnValueOnce({ list });

    const result = await runManualBackupAction("backup-key-1");

    expect(result).toEqual({ ok: true, data: { spreadsheetUrl: "https://docs.google.com/spreadsheets/d/sheet-1" } });
    expect(exportSheets).toHaveBeenCalledWith(expect.objectContaining({
      title: expect.stringContaining("2026-12-17"),
      tabs: {
        registrations: [["id", "program_title", "proof_path", "profiles"], ["reg-1", programLabel, "payment.png", '{"email":"student@ugm.ac.id"}']],
        attendance_records: [["id", "is_present"], ["attendance-1", "false"]],
        final_projects: [["id"], ["project-1"]],
        materials: [["id", "drive_file_id", "program_title"], ["material-1", "file-1", programLabel]],
        email_logs: [["id", "status"], ["email-1", "sent"]],
      },
    }));
    expect(archiveDrive).toHaveBeenCalledWith(expect.objectContaining({
      date: "2026-12-17",
      programs: [{
        programLabel,
        fileIds: ["file-1"],
        proofs: { commitment_proofs: ["payment.png"], refund_proofs: [] },
      }],
    }));
    expect(storageFrom.mock.calls.map(([bucket]) => bucket)).toEqual(["commitment_proofs", "refund_proofs"]);
    expect(query.callsFor("admin_logs", "update")[0]?.args[0]).toMatchObject({ status: "succeeded" });
    expect(revalidatePath).toHaveBeenCalledWith("/admin");
  });

  it("records a failed Google backup without reporting success", async () => {
    archiveDrive.mockRejectedValue(new Error("Google request failed"));

    await expect(runManualBackupAction("backup-key-1")).resolves.toMatchObject({ ok: false });
    expect(query.callsFor("admin_logs", "update")[0]?.args[0]).toMatchObject({ status: "failed" });
  });

  it("returns the prior spreadsheet for a repeated backup key", async () => {
    const spreadsheetUrl = "https://docs.google.com/spreadsheets/d/existing";
    rpc.mockResolvedValue({ data: { ...adminLog, status: "succeeded", metadata: { spreadsheetUrl } } });

    await expect(runManualBackupAction("backup-key-1")).resolves.toEqual({ ok: true, data: { spreadsheetUrl } });
    expect(exportSheets).not.toHaveBeenCalled();
    expect(archiveDrive).not.toHaveBeenCalled();
  });

  it("stops a delete when the database finds no recent successful backup", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "Penghapusan membutuhkan backup sukses dalam 24 jam terakhir." } });

    await expect(deleteDataByTypeAction("attendance_records", "delete-key-1")).resolves.toMatchObject({ ok: false, error: expect.stringMatching(/24 jam/) });
    expect(query.callsFor("attendance_records", "delete")).toHaveLength(0);
  });

  it("removes nested payment proof objects from storage without deleting registrations", async () => {
    const list = vi.fn()
      .mockResolvedValueOnce({ data: [{ name: "student", id: null }], error: null })
      .mockResolvedValueOnce({ data: [{ name: "proof.png", id: "file" }], error: null });
    const remove = vi.fn().mockResolvedValue({ error: null });
    storageFrom.mockImplementation((bucket: string) => ({
      list: bucket === "commitment_proofs" ? list : vi.fn().mockResolvedValue({ data: [], error: null }),
      remove,
    }));

    await expect(deleteDataByTypeAction("payment_proofs", "delete-key-1")).resolves.toEqual({ ok: true });
    expect(remove).toHaveBeenCalledExactlyOnceWith(["student/proof.png"]);
    expect(query.callsFor("registrations", "delete")).toHaveLength(0);
    expect(query.callsFor("admin_logs", "update").at(-1)?.args[0]).toMatchObject({ status: "succeeded" });
  });
});
