import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAttendanceData } from "@/lib/queries/attendance";
import { createSupabaseQueryMock } from "../helpers/supabaseQueryMock";

const mockGetUser = vi.fn();
const supabase = createSupabaseQueryMock();

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: supabase.from,
  })),
}));

describe("getAttendanceData", () => {
  beforeEach(() => {
    supabase.reset();
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
  });

  it("joins approved registrations with program period and schedule dates", async () => {
    supabase.setTable("registrations", [
      {
        id: "r1",
        program_title: "Pelatihan Genap - MatLab",
        attendance_records: [{ session_number: 1, present: true }],
      },
    ]);
    supabase.setTable("programs", [{ tag: "Pelatihan Genap", title: "MatLab" }]);
    supabase.setTable("session_schedules", [
      { program_title: "Pelatihan Genap - MatLab", session_date: "2026-02-02" },
      { program_title: "Pelatihan Genap - MatLab", session_date: "2026-03-05" },
    ]);

    const data = await getAttendanceData();

    expect(data.trainings).toHaveLength(1);
    expect(data.trainings[0]).toMatchObject({
      title: "MatLab",
      period: "Pelatihan Genap",
      date: "2 Feb - 5 Mar 2026",
      attendance: ["present", null, null, null, null, null],
    });
    expect(data.summary).toMatchObject({ active: 1, attended: 1, attendedTotal: 6 });
  });

  it("returns an empty summary when the user is signed out", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    const data = await getAttendanceData();

    expect(data.trainings).toEqual([]);
    expect(data.summary.active).toBe(0);
  });
});
