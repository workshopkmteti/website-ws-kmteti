import { describe, expect, it } from "vitest";
import {
  buildTraining,
  formatDateRange,
  summariseAttendance,
} from "@/features/attendance/summary";
import type { Training } from "@/types/attendance";

describe("formatDateRange", () => {
  it("shows start day and month, then end day, month and year", () => {
    expect(formatDateRange("2026-02-02", "2026-03-05")).toBe("2 Feb - 5 Mar 2026");
  });

  it("includes the start year when the range spans two years", () => {
    expect(formatDateRange("2025-12-20", "2026-01-24")).toBe("20 Des 2025 - 24 Jan 2026");
  });
});

describe("buildTraining", () => {
  const registration = {
    id: "r1",
    program_title: "Pelatihan Genap - MatLab",
    attendance_records: [
      { session_number: 1, present: true },
      { session_number: 2, present: false },
      { session_number: 4, present: true },
    ],
  };

  it("maps records into six ordered slots with null for unmarked sessions", () => {
    const training = buildTraining(registration, { tag: "Pelatihan Genap", title: "MatLab" }, [
      "2026-02-02",
      "2026-02-09",
      "2026-03-05",
    ]);

    expect(training.attendance).toEqual(["present", "absent", null, "present", null, null]);
  });

  it("derives title, period, weekday and date range", () => {
    const training = buildTraining(registration, { tag: "Pelatihan Genap", title: "MatLab" }, [
      "2026-03-05",
      "2026-02-02",
    ]);

    expect(training).toMatchObject({
      id: "r1",
      title: "MatLab",
      period: "Pelatihan Genap",
      day: "Senin",
      date: "2 Feb - 5 Mar 2026",
    });
  });

  it("falls back to placeholders when the program has no schedule yet", () => {
    const training = buildTraining(registration, undefined, []);

    expect(training).toMatchObject({ period: "-", day: "-", date: "Jadwal belum tersedia" });
  });
});

describe("summariseAttendance", () => {
  const trainings: Training[] = [
    {
      id: "a",
      title: "A",
      period: "-",
      day: "-",
      date: "-",
      attendance: ["present", "present", "absent", null, null, null],
    },
    {
      id: "b",
      title: "B",
      period: "-",
      day: "-",
      date: "-",
      attendance: ["present", "absent", "absent", "present", null, null],
    },
  ];

  it("counts present and absent sessions against all scheduled slots", () => {
    expect(summariseAttendance(trainings)).toEqual({
      active: 2,
      attended: 4,
      attendedTotal: 12,
      attendedPct: 33,
      absent: 3,
      absentTotal: 12,
      absentPct: 25,
    });
  });

  it("returns zero percentages without trainings", () => {
    expect(summariseAttendance([])).toEqual({
      active: 0,
      attended: 0,
      attendedTotal: 0,
      attendedPct: 0,
      absent: 0,
      absentTotal: 0,
      absentPct: 0,
    });
  });
});
