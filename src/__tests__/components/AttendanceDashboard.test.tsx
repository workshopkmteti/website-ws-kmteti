import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AttendanceDashboard from "@/components/attendance/AttendanceDashboard";
import { summariseAttendance } from "@/features/attendance/summary";
import type { Training } from "@/types/attendance";

const training: Training = {
  id: "r1",
  title: "MatLab",
  period: "Pelatihan Genap",
  day: "Senin",
  date: "2 Feb - 5 Mar 2026",
  attendance: ["present", "present", "absent", null, null, null],
};

describe("AttendanceDashboard", () => {
  it("renders six session slots and the attendance percentage per training", () => {
    render(<AttendanceDashboard trainings={[training]} summary={summariseAttendance([training])} />);

    const sessions = screen.getByRole("list", { name: "Status sesi" });
    expect(within(sessions).getAllByRole("listitem")).toHaveLength(6);

    expect(screen.getAllByRole("img", { name: /^(Hadir|Tidak hadir|Belum dicatat)$/ })).toHaveLength(6);
    expect(screen.getAllByText("33%").length).toBeGreaterThan(0);
    expect(screen.getByText("2 dari 6")).toBeInTheDocument();
  });

  it("shows an empty state when the participant has no approved training", () => {
    render(<AttendanceDashboard trainings={[]} summary={summariseAttendance([])} />);

    expect(screen.getByText(/belum ada pelatihan aktif/i)).toBeInTheDocument();
  });
});
