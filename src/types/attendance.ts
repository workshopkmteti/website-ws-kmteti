export type AttendanceStatus = "present" | "absent" | null;

export type Training = {
  id: string;
  title: string;
  period: string;
  day: string;
  date: string;
  attendance: AttendanceStatus[];
};

export type AttendanceSummary = {
  active: number;
  attended: number;
  attendedTotal: number;
  attendedPct: number;
  absent: number;
  absentTotal: number;
  absentPct: number;
};
