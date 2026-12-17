import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isCertificateEligible, TOTAL_SESSIONS } from "@/features/lms/eligibility";
import {
  buildStatCards,
  toAnnouncement,
  toScheduleEntry,
  type AnnouncementRow,
  type ScheduleRow,
} from "@/features/dashboard/summary";
import type { Announcement, ScheduleEntry, StatCard } from "@/types/dashboard";

type ApprovedRegistration = {
  id: string;
  program_title: string;
  attendance_records: Array<{ present: boolean }> | null;
  final_projects: Array<{ id: string }> | null;
};

export type DashboardData = {
  stats: StatCard[];
  schedule: ScheduleEntry[];
  announcements: Announcement[];
  openProgramTag: string | null;
};

const DASHBOARD_PANEL_LIMIT = 5;

async function getApprovedRegistrations(): Promise<ApprovedRegistration[]> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("registrations")
    .select("id, program_title, attendance_records(present), final_projects(id)")
    .eq("user_id", user.id)
    .eq("payment_status", "approved");

  return (data ?? []) as ApprovedRegistration[];
}

function summariseRegistrations(registrations: ApprovedRegistration[]): StatCard[] {
  let sessionsAttended = 0;
  let finalProjectsSubmitted = 0;
  let certificatesEligible = 0;

  for (const registration of registrations) {
    const records = registration.attendance_records ?? [];
    const absences = records.filter((record) => !record.present).length;
    const submitted = (registration.final_projects ?? []).length > 0;

    sessionsAttended += records.filter((record) => record.present).length;
    if (submitted) finalProjectsSubmitted += 1;
    if (isCertificateEligible(submitted, absences)) certificatesEligible += 1;
  }

  return buildStatCards({
    activeTrainings: registrations.length,
    sessionsAttended,
    sessionsTotal: registrations.length * TOTAL_SESSIONS,
    finalProjectsSubmitted,
    certificatesEligible,
  });
}

function todayInJakarta(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

export async function getUpcomingSchedule(limit?: number): Promise<ScheduleEntry[]> {
  const registrations = await getApprovedRegistrations();
  if (registrations.length === 0) return [];

  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("session_schedules")
    .select("id, program_title, title, session_date, start_time, end_time, mode")
    .in("program_title", [...new Set(registrations.map((r) => r.program_title))])
    .gte("session_date", todayInJakarta())
    .order("session_date", { ascending: true })
    .order("start_time", { ascending: true });

  if (limit) query = query.limit(limit);

  const { data } = await query;
  return ((data ?? []) as ScheduleRow[]).map(toScheduleEntry);
}

export async function getLatestAnnouncements(limit?: number): Promise<Announcement[]> {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("announcements")
    .select("id, title, body, created_at")
    .order("created_at", { ascending: false });

  if (limit) query = query.limit(limit);

  const { data } = await query;
  return ((data ?? []) as AnnouncementRow[]).map(toAnnouncement);
}

async function getOpenProgramTag(): Promise<string | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("programs")
    .select("tag, title")
    .eq("is_open", true)
    .order("created_at", { ascending: true })
    .limit(1);

  return data?.[0]?.tag ?? null;
}

export async function getDashboardData(): Promise<DashboardData> {
  const [registrations, schedule, announcements, openProgramTag] = await Promise.all([
    getApprovedRegistrations(),
    getUpcomingSchedule(DASHBOARD_PANEL_LIMIT),
    getLatestAnnouncements(DASHBOARD_PANEL_LIMIT),
    getOpenProgramTag(),
  ]);

  return {
    stats: summariseRegistrations(registrations),
    schedule,
    announcements,
    openProgramTag,
  };
}
