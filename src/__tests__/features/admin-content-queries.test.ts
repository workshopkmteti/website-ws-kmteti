import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAdminContentData } from "@/lib/queries/admin-content";
import { createSupabaseQueryMock } from "../helpers/supabaseQueryMock";

const supabase = createSupabaseQueryMock();
const getUser = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { getUser } }),
  createSupabaseAdminClient: () => ({ from: supabase.from }),
}));

describe("getAdminContentData", () => {
  beforeEach(() => {
    supabase.reset();
    supabase.setTable("profiles", [{ role: "admin" }]);
    getUser.mockResolvedValue({ data: { user: { id: "admin-1" } }, error: null });
  });

  it("returns existing content for admins, including closed programs", async () => {
    const programs = [{ id: "program-1", title: "MatLab", is_open: false }];
    const sessions = [{ id: "session-1", title: "Pengantar" }];
    const announcements = [{ id: "announcement-1", title: "Info" }];
    supabase.setTable("programs", programs);
    supabase.setTable("session_schedules", sessions);
    supabase.setTable("announcements", announcements);

    expect(await getAdminContentData()).toEqual({ data: { programs, sessions, announcements } });
    expect(supabase.callsFor("programs", "eq")).toEqual([]);
  });

  it("distinguishes an empty database from a failed read", async () => {
    expect(await getAdminContentData()).toEqual({
      data: { programs: [], sessions: [], announcements: [] },
    });
    supabase.failTable("session_schedules", "database unavailable");
    expect(await getAdminContentData()).toEqual({ error: "Gagal memuat konten." });
  });

  it("does not read content for participants", async () => {
    supabase.setTable("profiles", [{ role: "participant" }]);
    expect(await getAdminContentData()).toEqual({ error: "Forbidden" });
    expect(supabase.callsFor("programs", "select")).toEqual([]);
  });
});
