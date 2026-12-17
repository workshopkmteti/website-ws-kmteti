import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { archiveBinaryFilesInDrive, exportBackupToSheets, uploadMaterialToDrive } from "@/lib/google";

const files = { list: vi.fn(), create: vi.fn(), get: vi.fn(), update: vi.fn() };
const permissions = { create: vi.fn() };
const setCredentials = vi.fn();
const spreadsheets = { get: vi.fn(), batchUpdate: vi.fn() };

vi.mock("googleapis", () => ({
  google: {
    auth: {
      JWT: class {},
      OAuth2: class { setCredentials = setCredentials; },
    },
    drive: () => ({ files, permissions }),
    sheets: () => ({ spreadsheets }),
  },
}));

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("GOOGLE_CLIENT_ID", "");
  vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_EMAIL", "backup@example.com");
  vi.stubEnv("GOOGLE_PRIVATE_KEY", "mock-key");
  vi.stubEnv("GOOGLE_DRIVE_ROOT_FOLDER_ID", "drive-root");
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
      requestBody: expect.objectContaining({ parents: ["drive-root"] }),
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

  it("shares uploaded material by link and prefers OAuth refresh tokens", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "oauth-client");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "oauth-secret");
    vi.stubEnv("GOOGLE_REFRESH_TOKEN", "oauth-token");
    files.create.mockResolvedValue({ data: { id: "material-1", webViewLink: "https://drive.google.com/file/d/material-1/view" } });

    await expect(uploadMaterialToDrive({
      filename: "Modul.pdf", mimeType: "application/pdf", buffer: Buffer.from("pdf"),
    })).resolves.toMatchObject({ fileId: "material-1" });

    expect(setCredentials).toHaveBeenCalledWith({ refresh_token: "oauth-token" });
    expect(permissions.create).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      fileId: "material-1",
      requestBody: { type: "anyone", role: "reader", allowFileDiscovery: false },
    }));
  });

  it("moves material to the program's dated folder and uploads proofs to Bukti", async () => {
    for (const id of ["backups", "program", "date", "proofs", "proof-1", "proof-2"]) {
      files.create.mockResolvedValueOnce({ data: { id } });
    }
    files.get.mockResolvedValue({ data: { parents: ["current-folder"] } });
    const loadProof = vi.fn().mockResolvedValue({ mimeType: "image/png", buffer: Buffer.from("proof") });

    await expect(archiveBinaryFilesInDrive({
      date: "2026-12-17",
      programs: [{
        programLabel: "Pelatihan Genap - Mat'Lab",
        fileIds: ["material-1", "material-1"],
        proofs: { commitment_proofs: ["student/one.png"], refund_proofs: ["registration/two.png"] },
      }],
      loadProof,
    })).resolves.toEqual({ movedCount: 1, uploadedCount: 2 });

    expect(files.update).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      fileId: "material-1", addParents: "date", removeParents: "current-folder",
    }));
    expect(files.list).toHaveBeenCalledWith(expect.objectContaining({ q: expect.stringContaining("name = 'Pelatihan Genap - Mat\\'Lab'") }));
    expect(files.create.mock.calls.map(([request]) => request.requestBody)).toMatchObject([
      { name: "Backups", parents: ["drive-root"] },
      { name: "Pelatihan Genap - Mat'Lab", parents: ["backups"] },
      { name: "2026-12-17", parents: ["program"] },
      { name: "Bukti", parents: ["date"] },
      { name: "one.png", description: "commitment_proofs/student/one.png", parents: ["proofs"] },
      { name: "two.png", description: "refund_proofs/registration/two.png", parents: ["proofs"] },
    ]);
    expect(loadProof.mock.calls).toEqual([["commitment_proofs", "student/one.png"], ["refund_proofs", "registration/two.png"]]);
  });

  it("reuses dated program folders and skips materials already in the archive", async () => {
    for (const id of ["backups", "program", "date"]) {
      files.list.mockResolvedValueOnce({ data: { files: [{ id }] } });
    }
    files.get.mockResolvedValue({ data: { parents: ["date"] } });

    await archiveBinaryFilesInDrive({
      date: "2026-12-17",
      programs: [{ programLabel: "Pelatihan Genap - MatLab", fileIds: ["material-1"], proofs: {} }],
      loadProof: vi.fn(),
    });

    expect(files.create).not.toHaveBeenCalled();
    expect(files.update).not.toHaveBeenCalled();
  });
});
