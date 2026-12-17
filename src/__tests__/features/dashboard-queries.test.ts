import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseQueryMock } from "../helpers/supabaseQueryMock";
import {
  getDashboardData,
  getLatestAnnouncements,
  getUpcomingSchedule,
} from "@/lib/queries/dashboard";

const mockGetUser = vi.fn();
const supabase = createSupabaseQueryMock();

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: supabase.from,
  })),
}));

describe("dashboard queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    supabase.reset();
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-05-17T17:00:00.000Z"));
  });

  afterEach(() => vi.useRealTimers());

  it("aggregates approved registrations, counts Jakarta week assignments and counts sessions independently of the panel limit", async () => {
    supabase.setTable("registrations", [
      {
        id: "r1",
        program_title: "MatLab",
        attendance_records: [
          { present: true },
          { present: true },
          { present: true },
          { present: true },
          { present: false },
        ],
      },
      {
        id: "r2",
        program_title: "Proteus #2",
        attendance_records: [{ present: false }, { present: false }, { present: false }],
      },
    ]);
    supabase.setTable("programs", [{ tag: "Pelatihan Genap", title: "MatLab" }]);
    supabase.setCount("assignments", 12);
    supabase.setCount("assignment_submissions", 3);
    supabase.setCount("session_schedules", 9);

    const data = await getDashboardData();

    expect(data.stats.map((card) => card.value)).toEqual(["2", "3 / 12", "9", "33%"]);
    expect(data.openProgramTag).toBe("Pelatihan Genap");
    expect(supabase.callsFor("registrations", "eq").map((call) => call.args)).toEqual([
      ["user_id", "user-1"],
      ["payment_status", "approved"],
    ]);
    expect(supabase.callsFor("assignments", "in")[0].args).toEqual([
      "program_title", ["MatLab", "Proteus #2"],
    ]);
    expect(supabase.callsFor("assignment_submissions", "in").map((call) => call.args)).toEqual([
      ["registration_id", ["r1", "r2"]],
      ["assignments.program_title", ["MatLab", "Proteus #2"]],
    ]);
    expect(supabase.callsFor("assignments", "gte")[0].args).toEqual([
      "due_at", "2026-05-17T17:00:00.000Z",
    ]);
    expect(supabase.callsFor("assignments", "lt")[0].args).toEqual([
      "due_at", "2026-05-24T17:00:00.000Z",
    ]);
    expect(supabase.callsFor("assignment_submissions", "gte")[0].args).toEqual([
      "assignments.due_at", "2026-05-17T17:00:00.000Z",
    ]);
    expect(supabase.callsFor("assignment_submissions", "lt")[0].args).toEqual([
      "assignments.due_at", "2026-05-24T17:00:00.000Z",
    ]);
    expect(supabase.callsFor("session_schedules", "in").map((call) => call.args)).toEqual([
      ["program_title", ["MatLab", "Proteus #2"]],
      ["program_title", ["MatLab", "Proteus #2"]],
    ]);
    expect(supabase.callsFor("session_schedules", "gte").map((call) => call.args)).toEqual([
      ["session_date", "2026-05-18"],
      ["session_date", "2026-05-18"],
    ]);
    expect(supabase.callsFor("session_schedules", "lt")[0].args).toEqual([
      "session_date", "2026-05-25",
    ]);
    expect(supabase.callsFor("session_schedules", "limit").map((call) => call.args)).toEqual([[5]]);
  });

  it("keeps Sunday evening Jakarta deadlines in the current week until local midnight", async () => {
    vi.setSystemTime(new Date("2026-05-17T16:59:59.999Z"));
    supabase.setTable("registrations", [
      { id: "r1", program_title: "MatLab", attendance_records: null },
    ]);

    await getDashboardData();

    expect(supabase.callsFor("assignments", "gte")[0].args).toEqual([
      "due_at", "2026-05-10T17:00:00.000Z",
    ]);
    expect(supabase.callsFor("assignments", "lt")[0].args).toEqual([
      "due_at", "2026-05-17T17:00:00.000Z",
    ]);
    expect(supabase.callsFor("session_schedules", "lt")[0].args).toEqual([
      "session_date", "2026-05-24",
    ]);
  });

  it("filters schedule to the participant's approved programs and maps rows", async () => {
    supabase.setTable("registrations", [
      { id: "r1", program_title: "MatLab", attendance_records: [] },
    ]);
    supabase.setTable("session_schedules", [
      {
        id: "s1",
        program_title: "MatLab",
        title: "Sesi 1",
        session_date: "2026-05-20",
        start_time: "13:00:00",
        end_time: "15:00:00",
        mode: "Online",
      },
    ]);

    const schedule = await getUpcomingSchedule();

    expect(schedule).toHaveLength(1);
    expect(schedule[0]).toMatchObject({ id: "s1", date: 20, mode: "Online" });
    expect(supabase.callsFor("session_schedules", "in")[0].args).toEqual([
      "program_title",
      ["MatLab"],
    ]);
  });

  it("returns no schedule when the participant has no approved registration", async () => {
    supabase.setTable("registrations", []);

    expect(await getUpcomingSchedule()).toEqual([]);
  });

  it("maps announcements newest first", async () => {
    supabase.setTable("announcements", [
      { id: "a1", title: "Halo", body: "Isi", created_at: "2026-05-06T03:00:00.000Z" },
    ]);

    const announcements = await getLatestAnnouncements();

    expect(announcements).toEqual([
      { id: "a1", iconSrc: "/pengumumanicon.svg", title: "Halo", date: "May 6, 2026", body: "Isi" },
    ]);
  });

  it("returns empty data when the user is not signed in", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    const data = await getDashboardData();

    expect(data.stats.map((card) => card.value)).toEqual(["0", "0 / 0", "0", "0%"]);
    expect(data.schedule).toEqual([]);
    expect(supabase.callsFor("assignments", "select")).toEqual([]);
    expect(supabase.callsFor("assignment_submissions", "select")).toEqual([]);
    expect(supabase.callsFor("session_schedules", "select")).toEqual([]);
  });
});
