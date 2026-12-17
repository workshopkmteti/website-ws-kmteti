import { beforeEach, describe, expect, it, vi } from "vitest";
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
  });

  it("aggregates stats from approved registrations", async () => {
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
        final_projects: [{ id: "f1" }],
      },
      {
        id: "r2",
        program_title: "Proteus #2",
        attendance_records: [{ present: false }, { present: false }, { present: false }],
        final_projects: [],
      },
    ]);
    supabase.setTable("programs", [{ tag: "Pelatihan Genap", title: "MatLab" }]);

    const data = await getDashboardData();

    expect(data.stats.map((card) => card.value)).toEqual(["2", "4 / 12", "1 / 2", "1"]);
    expect(data.openProgramTag).toBe("Pelatihan Genap");
  });

  it("filters schedule to the participant's approved programs and maps rows", async () => {
    supabase.setTable("registrations", [
      { id: "r1", program_title: "MatLab", attendance_records: [], final_projects: [] },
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

    expect(data.stats.map((card) => card.value)).toEqual(["0", "0 / 0", "0 / 0", "0"]);
    expect(data.schedule).toEqual([]);
  });
});
