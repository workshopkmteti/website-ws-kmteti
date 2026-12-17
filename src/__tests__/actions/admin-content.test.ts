import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createAnnouncementAction,
  createProgramAction,
  createSessionScheduleAction,
  deleteAnnouncementAction,
  deleteProgramAction,
  deleteSessionScheduleAction,
  updateProgramAction,
  updateSessionScheduleAction,
} from "@/actions/admin-content";
import { createSupabaseQueryMock } from "../helpers/supabaseQueryMock";

const getUser = vi.fn();
const revalidatePath = vi.fn();
const supabase = createSupabaseQueryMock();

vi.mock("next/cache", () => ({
  revalidatePath: (path: string) => revalidatePath(path),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { getUser } }),
  createSupabaseAdminClient: () => ({ from: supabase.from }),
}));

const programId = "29b92e3a-0175-43f5-8c30-d0d9caecf059";
const sessionId = "6cd72426-fbac-46fc-8fc8-e026648ea121";
const announcementId = "1c1ebeb5-834e-410e-ba63-b722861e9c30";
const program = { id: programId, tag: "Pelatihan Genap", title: "Proteus #2" };
const session = {
  program_title: "Pelatihan Genap - Proteus #2",
  session_number: "2",
  title: "Simulasi",
  session_date: "2026-12-19",
  start_time: "09:00",
  end_time: "12:00",
  mode: "Offline",
};
const announcement = { title: "Perubahan jadwal", body: "Sesi dipindah ke hari Sabtu." };

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

const mutations = [
  { name: "create program", table: "programs", method: "insert", run: () => createProgramAction(form(program)) },
  { name: "update program", table: "programs", method: "update", run: () => updateProgramAction(programId, form(program)) },
  { name: "delete program", table: "programs", method: "delete", run: () => deleteProgramAction(programId) },
  { name: "create session", table: "session_schedules", method: "insert", run: () => createSessionScheduleAction(form(session)) },
  { name: "update session", table: "session_schedules", method: "update", run: () => updateSessionScheduleAction(sessionId, form(session)) },
  { name: "delete session", table: "session_schedules", method: "delete", run: () => deleteSessionScheduleAction(sessionId) },
  { name: "create announcement", table: "announcements", method: "insert", run: () => createAnnouncementAction(form(announcement)) },
  { name: "delete announcement", table: "announcements", method: "delete", run: () => deleteAnnouncementAction(announcementId) },
];

describe("admin content actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    supabase.reset();
    getUser.mockResolvedValue({ data: { user: { id: "admin-1" } }, error: null });
    supabase.setTable("profiles", [{ role: "admin" }]);
    supabase.setTable("programs", [program]);
    supabase.setTable("session_schedules", [{ id: sessionId }]);
    supabase.setTable("announcements", [{ id: announcementId }]);
  });

  it.each(mutations)("rejects a participant who tries to $name", async ({ table, method, run }) => {
    supabase.setTable("profiles", [{ role: "participant" }]);
    expect(await run()).toEqual({ ok: false, error: "Forbidden" });
    expect(supabase.callsFor(table, method)).toEqual([]);
  });

  it("rejects unauthenticated requests before querying profiles", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    expect(await deleteProgramAction(programId)).toEqual({ ok: false, error: "Unauthorized" });
    expect(supabase.callsFor("profiles", "select")).toEqual([]);
  });

  it.each(mutations)("allows an admin to $name", async ({ table, method, run }) => {
    expect(await run()).toEqual({ ok: true });
    expect(supabase.callsFor(table, method)).toHaveLength(1);
    expect(revalidatePath).toHaveBeenCalledWith("/admin/content");
  });

  it("persists the normalized program and scopes edits by ID", async () => {
    await updateProgramAction(programId, form({ ...program, is_open: "on" }));
    expect(supabase.callsFor("programs", "update")[0].args[0]).toMatchObject({
      tag: program.tag,
      title: program.title,
      slug: "proteus-2",
      is_open: true,
    });
    expect(supabase.callsFor("programs", "eq")[0].args).toEqual(["id", programId]);
  });

  it("rejects an update without a record ID", async () => {
    const missingId = undefined as unknown as string;
    expect(await updateProgramAction(missingId, form(program))).toMatchObject({ ok: false });
    expect(await updateSessionScheduleAction(missingId, form(session))).toMatchObject({ ok: false });
    expect(supabase.callsFor("programs", "insert")).toEqual([]);
    expect(supabase.callsFor("session_schedules", "insert")).toEqual([]);
  });

  it("rejects an invalid WhatsApp link before writing", async () => {
    const result = await createProgramAction(form({ ...program, whatsapp_group_url: "https://example.com" }));
    expect(result.ok).toBe(false);
    expect(supabase.callsFor("programs", "insert")).toEqual([]);
  });

  it("stores a session against the existing program label and refreshes its dashboard view", async () => {
    await createSessionScheduleAction(form(session));
    expect(supabase.callsFor("session_schedules", "insert")[0].args[0]).toEqual({
      ...session,
      session_number: 2,
      meet_url: "",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/jadwal");
  });

  it("rejects a schedule for a label that is not in programs", async () => {
    const result = await createSessionScheduleAction(form({ ...session, program_title: "Proteus #2" }));
    expect(result.ok).toBe(false);
    expect(supabase.callsFor("session_schedules", "insert")).toEqual([]);
  });

  it("rejects a session that ends before it starts", async () => {
    const result = await updateSessionScheduleAction(sessionId, form({ ...session, end_time: "08:00" }));
    expect(result.ok).toBe(false);
    expect(supabase.callsFor("session_schedules", "update")).toEqual([]);
  });

  it("reports a missing record without revalidating", async () => {
    supabase.setTable("session_schedules", []);
    expect(await deleteSessionScheduleAction(sessionId)).toMatchObject({ ok: false });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("reports a failed database write without revalidating", async () => {
    supabase.failTable("announcements", "database unavailable");
    expect(await createAnnouncementAction(form(announcement))).toMatchObject({ ok: false });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
