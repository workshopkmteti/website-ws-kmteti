import { TOTAL_SESSIONS } from "@/features/lms/eligibility";
import type { ProgramIdentity } from "@/features/programs/label";
import type { AttendanceStatus, AttendanceSummary, Training } from "@/types/attendance";

export type AttendanceRegistration = {
  id: string;
  program_title: string;
  attendance_records: Array<{ session_number: number; present: boolean }> | null;
};

function formatDayMonth(isoDate: string, withYear: boolean): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    ...(withYear && { year: "numeric" }),
    timeZone: "UTC",
  });
}

export function formatDateRange(startIso: string, endIso: string): string {
  const spansYears = startIso.slice(0, 4) !== endIso.slice(0, 4);
  return `${formatDayMonth(startIso, spansYears)} - ${formatDayMonth(endIso, true)}`;
}

export function buildTraining(
  registration: AttendanceRegistration,
  program: ProgramIdentity | undefined,
  scheduleDates: string[],
): Training {
  const records = registration.attendance_records ?? [];
  const attendance: AttendanceStatus[] = Array.from({ length: TOTAL_SESSIONS }, (_, index) => {
    const record = records.find((item) => item.session_number === index + 1);
    if (!record) return null;
    return record.present ? "present" : "absent";
  });

  const sortedDates = [...scheduleDates].sort();
  const hasSchedule = sortedDates.length > 0;

  return {
    id: registration.id,
    title: program?.title ?? registration.program_title,
    period: program?.tag ?? "-",
    day: hasSchedule
      ? new Date(`${sortedDates[0]}T00:00:00Z`).toLocaleDateString("id-ID", {
          weekday: "long",
          timeZone: "UTC",
        })
      : "-",
    date: hasSchedule
      ? formatDateRange(sortedDates[0], sortedDates[sortedDates.length - 1])
      : "Jadwal belum tersedia",
    attendance,
  };
}

function toPercentage(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}

export function summariseAttendance(trainings: Training[]): AttendanceSummary {
  const slots = trainings.flatMap((training) => training.attendance);
  const attended = slots.filter((status) => status === "present").length;
  const absent = slots.filter((status) => status === "absent").length;
  const total = trainings.length * TOTAL_SESSIONS;

  return {
    active: trainings.length,
    attended,
    attendedTotal: total,
    attendedPct: toPercentage(attended, total),
    absent,
    absentTotal: total,
    absentPct: toPercentage(absent, total),
  };
}
