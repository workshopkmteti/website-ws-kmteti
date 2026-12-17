import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getDashboardData,
  getLatestAnnouncements,
  getUpcomingSchedule,
} from "@/lib/queries/dashboard";

const mockGetUser = vi.fn();
const tableResults = new Map<string, unknown>();
const recordedCalls: Array<{ table: string; method: string; args: unknown[] }> = [];

function queryFor(table: string) {
  const query: Record<string, unknown> = {};
  for (const method of ["select", "eq", "in", "gte", "order", "limit"]) {
    query[method] = (...args: unknown[]) => {
      recordedCalls.push({ table, method, args });
      return query;
    };
  }
  query.then = (resolve: (value: unknown) => unknown) =>
    resolve({ data: tableResults.get(table) ?? [], error: null });
  return query;
}

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: (table: string) => queryFor(table),
  })),
}));

describe("dashboard queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tableResults.clear();
    recordedCalls.length = 0;
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
  });

  it("aggregates stats from approved registrations", async () => {
    tableResults.set("registrations", [
      {
        id: "r1",
        program_title: "MatLab",
        attendance_records: [{ present: true }, { present: true }, { present: false }],
        final_projects: [{ id: "f1" }],
      },
      {
        id: "r2",
        program_title: "Proteus #2",
        attendance_records: [{ present: false }, { present: false }, { present: false }],
        final_projects: [],
      },
    ]);
    tableResults.set("programs", [{ tag: "Pelatihan Genap", title: "MatLab" }]);

    const data = await getDashboardData();

    expect(data.stats.map((card) => card.value)).toEqual(["2", "2 / 12", "1 / 2", "1"]);
    expect(data.openProgramTag).toBe("Pelatihan Genap");
  });

  it("filters schedule to the participant's approved programs and maps rows", async () => {
    tableResults.set("registrations", [
      { id: "r1", program_title: "MatLab", attendance_records: [], final_projects: [] },
    ]);
    tableResults.set("session_schedules", [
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
    expect(
      recordedCalls.some(
        (call) =>
          call.table === "session_schedules" &&
          call.method === "in" &&
          JSON.stringify(call.args) === JSON.stringify(["program_title", ["MatLab"]]),
      ),
    ).toBe(true);
  });

  it("returns no schedule when the participant has no approved registration", async () => {
    tableResults.set("registrations", []);

    expect(await getUpcomingSchedule()).toEqual([]);
  });

  it("maps announcements newest first", async () => {
    tableResults.set("announcements", [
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
