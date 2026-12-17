import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  buildTraining,
  summariseAttendance,
  type AttendanceRegistration,
} from "@/features/attendance/summary";
import { programLabel } from "@/features/programs/label";
import type { AttendanceSummary, Training } from "@/types/attendance";

export type AttendanceData = {
  trainings: Training[];
  summary: AttendanceSummary;
};

export async function getAttendanceData(): Promise<AttendanceData> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { trainings: [], summary: summariseAttendance([]) };

  const { data: registrations } = await supabase
    .from("registrations")
    .select("id, program_title, attendance_records(session_number, present)")
    .eq("user_id", user.id)
    .eq("payment_status", "approved")
    .order("created_at", { ascending: true });

  const approved = (registrations ?? []) as AttendanceRegistration[];
  if (approved.length === 0) return { trainings: [], summary: summariseAttendance([]) };

  const titles = [...new Set(approved.map((registration) => registration.program_title))];
  const [{ data: programs }, { data: schedules }] = await Promise.all([
    supabase.from("programs").select("tag, title"),
    supabase.from("session_schedules").select("program_title, session_date").in("program_title", titles),
  ]);

  const trainings = approved.map((registration) => {
    const program = programs?.find((item) => programLabel(item) === registration.program_title);
    const dates = (schedules ?? [])
      .filter((schedule) => schedule.program_title === registration.program_title)
      .map((schedule) => String(schedule.session_date));
    return buildTraining(registration, program, dates);
  });

  return { trainings, summary: summariseAttendance(trainings) };
}
