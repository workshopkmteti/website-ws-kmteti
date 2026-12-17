import { describe, expect, it } from "vitest";
import {
  buildStatCards,
  getGreetingByHour,
  toAnnouncement,
  toScheduleEntry,
} from "@/features/dashboard/summary";

describe("getGreetingByHour", () => {
  it.each([
    [5, "G'morning"],
    [11, "G'morning"],
    [12, "G'noon"],
    [15, "G'afternoon"],
    [18, "G'evening"],
    [3, "G'evening"],
  ])("hour %i greets with %s", (hour, expected) => {
    expect(getGreetingByHour(hour)).toBe(expected);
  });
});

describe("toScheduleEntry", () => {
  const row = {
    id: "s1",
    program_title: "MatLab",
    title: "Pengenalan MATLAB",
    session_date: "2026-05-20",
    start_time: "13:00:00",
    end_time: "15:00:00",
    mode: "Offline" as const,
  };

  it("formats date parts without shifting the calendar day", () => {
    expect(toScheduleEntry(row)).toMatchObject({
      id: "s1",
      dayName: "WED",
      month: "MAY",
      date: 20,
      title: "Pengenalan MATLAB",
      trainingName: "MatLab",
      timeStart: "13:00",
      timeEnd: "15:00",
      mode: "Offline",
    });
  });

  it("uses green for online and purple for offline sessions", () => {
    expect(toScheduleEntry({ ...row, mode: "Online" }).dotColor).toBe("green");
    expect(toScheduleEntry(row).dotColor).toBe("purple");
  });
});

describe("toAnnouncement", () => {
  it("formats the creation date and picks a default icon", () => {
    const announcement = toAnnouncement({
      id: "a1",
      title: "Pelatihan dibuka",
      body: "Daftar sekarang",
      created_at: "2026-05-06T03:00:00.000Z",
    });

    expect(announcement).toEqual({
      id: "a1",
      iconSrc: "/pengumumanicon.svg",
      title: "Pelatihan dibuka",
      date: "May 6, 2026",
      body: "Daftar sekarang",
    });
  });
});

describe("buildStatCards", () => {
  it("shows enrolment, weekly assignments, upcoming classes and rounded attendance progress", () => {
    const cards = buildStatCards({
      activeTrainings: 2,
      sessionsAttended: 7,
      sessionsTotal: 12,
      weeklySubmissions: 2,
      weeklyAssignments: 5,
      upcomingClasses: 8,
    });

    expect(cards.map((card) => [card.label, card.value, card.sub])).toEqual([
      ["Pelatihan", "2", "Aktif"],
      ["Completed Tasks", "2 / 5", "Minggu ini"],
      ["Kelas Mendatang", "8", "Dalam 7 hari"],
      ["Progress", "58%", "Pelatihan"],
    ]);
  });

  it("shows zeros when the participant has no approved registration", () => {
    const cards = buildStatCards({
      activeTrainings: 0,
      sessionsAttended: 0,
      sessionsTotal: 0,
      weeklySubmissions: 0,
      weeklyAssignments: 0,
      upcomingClasses: 0,
    });

    expect(cards.map((card) => card.value)).toEqual(["0", "0 / 0", "0", "0%"]);
  });
});
