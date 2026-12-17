import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { archiveBinaryFilesInDrive, exportBackupToSheets } from "@/lib/google";

const files = { list: vi.fn(), create: vi.fn(), get: vi.fn(), update: vi.fn() };
const spreadsheets = { get: vi.fn(), batchUpdate: vi.fn() };

vi.mock("googleapis", () => ({
  google: {
    auth: { JWT: class {} },
    drive: () => ({ files }),
    sheets: () => ({ spreadsheets }),
  },
}));

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("GOOGLE_CLIENT_ID", "");
  vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_EMAIL", "backup@example.com");
  vi.stubEnv("GOOGLE_PRIVATE_KEY", "mock-key");
  vi.stubEnv("GOOGLE_DRIVE_ROOT_FOLDER_ID", "materials-root");
  vi.stubEnv("GOOGLE_BACKUP_ROOT_FOLDER_ID", "restricted-backup-root");
  files.list.mockResolvedValue({ data: { files: [] } });
});
afterEach(() => vi.unstubAllEnvs());

describe("Google backup", () => {
  it("creates separate tabs and writes formula-like values as text", async () => {
    files.create.mockResolvedValue({ data: { id: "sheet-1" } });
    spreadsheets.get.mockResolvedValue({ data: { sheets: [{ properties: { sheetId: 0, title: "Sheet1" } }] } });

    await expect(exportBackupToSheets({
      title: "Workshop-2026-12-17",
      backupId: "job-1",
      tabs: { registrations: [["name"], ["=1+1"]], materials: [["id"]] },
    })).resolves.toEqual({ spreadsheetId: "sheet-1", spreadsheetUrl: "https://docs.google.com/spreadsheets/d/sheet-1" });

    expect(files.create).toHaveBeenCalledWith(expect.objectContaining({
      requestBody: expect.objectContaining({ parents: ["restricted-backup-root"] }),
    }));
    expect(spreadsheets.batchUpdate).toHaveBeenCalledWith(expect.objectContaining({
      spreadsheetId: "sheet-1",
      requestBody: { requests: expect.arrayContaining([
        { addSheet: { properties: { sheetId: 1, title: "registrations", gridProperties: { rowCount: 2, columnCount: 1 } } } },
        { addSheet: { properties: { sheetId: 2, title: "materials", gridProperties: { rowCount: 1, columnCount: 1 } } } },
        { deleteSheet: { sheetId: 0 } },
        { updateCells: expect.objectContaining({ rows: [
          { values: [{ userEnteredValue: { stringValue: "name" } }] },
          { values: [{ userEnteredValue: { stringValue: "=1+1" } }] },
        ] }) },
      ]) },
    }));
  });

  it("reuses the spreadsheet created for the same backup", async () => {
    files.list.mockResolvedValue({ data: { files: [{ id: "sheet-1" }] } });
    spreadsheets.get.mockResolvedValue({ data: { sheets: [{ properties: { sheetId: 1, title: "materials" } }] } });

    await exportBackupToSheets({ title: "Workshop-2026-12-17", backupId: "job-1", tabs: { materials: [["id"]] } });

    expect(files.create).not.toHaveBeenCalled();
    expect(spreadsheets.batchUpdate).toHaveBeenCalledTimes(1);
  });

  it("moves each material once and uploads both proof types into the dated archive", async () => {
    for (const id of ["backups", "date", "job", "materials", "commitments", "proof-1", "refunds", "proof-2"]) {
      files.create.mockResolvedValueOnce({ data: { id } });
    }
    files.get.mockResolvedValue({ data: { parents: ["current-folder"] } });
    const loadProof = vi.fn().mockResolvedValue({ mimeType: "image/png", buffer: Buffer.from("proof") });

    await expect(archiveBinaryFilesInDrive({
      backupId: "job-1",
      date: "2026-12-17",
      fileIds: ["material-1", "material-1"],
      proofs: { commitment_proofs: ["student/one.png"], refund_proofs: ["registration/two.png"] },
      loadProof,
    })).resolves.toEqual({ movedCount: 1, uploadedCount: 2 });

    expect(files.update).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      fileId: "material-1", addParents: "materials", removeParents: "current-folder",
    }));
    expect(files.create.mock.calls.map(([request]) => request.requestBody)).toMatchObject([
      { name: "Backups", parents: ["restricted-backup-root"] },
      { name: "2026-12-17", parents: ["backups"] },
      { name: "job-1", parents: ["date"] },
      { name: "materials", parents: ["job"] },
      { name: "commitment_proofs", parents: ["job"] },
      { name: "one.png", description: "student/one.png", parents: ["commitments"] },
      { name: "refund_proofs", parents: ["job"] },
      { name: "two.png", description: "registration/two.png", parents: ["refunds"] },
    ]);
    expect(loadProof.mock.calls).toEqual([["commitment_proofs", "student/one.png"], ["refund_proofs", "registration/two.png"]]);
  });
});
