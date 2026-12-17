import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAdminBackupLogs } from "@/lib/queries/admin-backup";
import { createSupabaseQueryMock } from "@/__tests__/helpers/supabaseQueryMock";

const query = createSupabaseQueryMock();
const requireAdmin = vi.fn();

vi.mock("@/lib/auth/require-admin", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseAdminClient: () => ({ from: query.from }) }));

beforeEach(() => {
  query.reset();
  requireAdmin.mockReset().mockResolvedValue({ userId: "admin-1" });
});

describe("getAdminBackupLogs", () => {
  it("reads the latest audit history and exposes only valid spreadsheet links", async () => {
    const backup = { id: "bk-1", action_type: "backup", target: "all", status: "succeeded", created_at: "2026-12-17T01:00:00Z" };
    const spreadsheetUrl = "https://docs.google.com/spreadsheets/d/sheet-1";
    query.setTable("admin_logs", [
      { ...backup, metadata: { spreadsheetUrl, other: "internal" } },
      { ...backup, id: "bk-2", metadata: { spreadsheetUrl: "https://example.org/spreadsheets/d/sheet-1" } },
    ]);

    expect(await getAdminBackupLogs()).toEqual([
      { id: "bk-1", action: "backup", target: "all", status: "succeeded", createdAt: backup.created_at, spreadsheetUrl },
      { id: "bk-2", action: "backup", target: "all", status: "succeeded", createdAt: backup.created_at, spreadsheetUrl: null },
    ]);
    expect(query.callsFor("admin_logs", "order")[0].args).toEqual(["created_at", { ascending: false }]);
  });

  it("protects the history and distinguishes an unavailable audit log from an empty one", async () => {
    expect(await getAdminBackupLogs()).toEqual([]);
    query.failTable("admin_logs", "unavailable");
    expect(await getAdminBackupLogs()).toBeNull();

    query.reset();
    requireAdmin.mockResolvedValue({ error: "Forbidden" });
    expect(await getAdminBackupLogs()).toBeNull();
    expect(query.callsFor("admin_logs", "select")).toHaveLength(0);
  });
});
