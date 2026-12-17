import { createSupabaseServerClient } from "@/lib/supabase/server";
import { TOTAL_SESSIONS } from "@/features/lms/eligibility";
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
};

export type DashboardData = {
  stats: StatCard[];
  schedule: ScheduleEntry[];
  announcements: Announcement[];
  openProgramTag: string | null;
};

const DASHBOARD_PANEL_LIMIT = 5;
const UPCOMING_DAYS = 7;

type SupabaseClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

async function getApprovedRegistrations(supabase: SupabaseClient): Promise<ApprovedRegistration[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("registrations")
    .select("id, program_title, attendance_records(present)")
    .eq("user_id", user.id)
    .eq("payment_status", "approved");

  return (data ?? []) as ApprovedRegistration[];
}

function todayInJakarta(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

function addCalendarDays(date: string, days: number): string {
  const calendar = new Date(`${date}T00:00:00Z`);
  calendar.setUTCDate(calendar.getUTCDate() + days);
  return calendar.toISOString().slice(0, 10);
}

function jakartaWeek(today: string) {
  const dayOfWeek = new Date(`${today}T00:00:00Z`).getUTCDay();
  const monday = addCalendarDays(today, -((dayOfWeek + 6) % 7));
  const nextMonday = addCalendarDays(monday, 7);
  return {
    start: new Date(`${monday}T00:00:00+07:00`).toISOString(),
    end: new Date(`${nextMonday}T00:00:00+07:00`).toISOString(),
  };
}

async function getStatCards(
  supabase: SupabaseClient,
  registrations: ApprovedRegistration[],
  programs: string[],
  today: string,
): Promise<StatCard[]> {
  const week = jakartaWeek(today);
  const countOnly = { count: "exact", head: true } as const;
  const [assignments, submissions, classes] = programs.length
    ? await Promise.all([
        supabase.from("assignments").select("id", countOnly)
          .in("program_title", programs)
          .gte("due_at", week.start)
          .lt("due_at", week.end),
        supabase.from("assignment_submissions").select("id, assignments!inner(id)", countOnly)
          .in("registration_id", registrations.map(({ id }) => id))
          .in("assignments.program_title", programs)
          .gte("assignments.due_at", week.start)
          .lt("assignments.due_at", week.end),
        supabase.from("session_schedules").select("id", countOnly)
          .in("program_title", programs)
          .gte("session_date", today)
          .lt("session_date", addCalendarDays(today, UPCOMING_DAYS)),
      ])
    : [];
  return buildStatCards({
    activeTrainings: registrations.length,
    sessionsAttended: registrations.reduce(
      (total, { attendance_records }) => total + (attendance_records ?? []).filter(({ present }) => present).length,
      0,
    ),
    sessionsTotal: registrations.length * TOTAL_SESSIONS,
    weeklyAssignments: assignments?.count ?? 0,
    weeklySubmissions: submissions?.count ?? 0,
    upcomingClasses: classes?.count ?? 0,
  });
}

function approvedProgramTitles(registrations: ApprovedRegistration[]): string[] {
  return [...new Set(registrations.map(({ program_title }) => program_title))];
}

async function queryUpcomingSchedule(
  supabase: SupabaseClient,
  programs: string[],
  today: string,
  limit?: number,
): Promise<ScheduleEntry[]> {
  if (programs.length === 0) return [];
  let query = supabase
    .from("session_schedules")
    .select("id, program_title, title, session_date, start_time, end_time, mode")
    .in("program_title", programs)
    .gte("session_date", today)
    .order("session_date", { ascending: true })
    .order("start_time", { ascending: true });

  if (limit) query = query.limit(limit);

  const { data } = await query;
  return ((data ?? []) as ScheduleRow[]).map(toScheduleEntry);
}

export async function getUpcomingSchedule(limit?: number): Promise<ScheduleEntry[]> {
  const supabase = await createSupabaseServerClient();
  const registrations = await getApprovedRegistrations(supabase);
  return queryUpcomingSchedule(supabase, approvedProgramTitles(registrations), todayInJakarta(), limit);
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
  const supabase = await createSupabaseServerClient();
  const today = todayInJakarta();
  const registrations = await getApprovedRegistrations(supabase);
  const programs = approvedProgramTitles(registrations);
  const [stats, schedule, announcements, openProgramTag] = await Promise.all([
    getStatCards(supabase, registrations, programs, today),
    queryUpcomingSchedule(supabase, programs, today, DASHBOARD_PANEL_LIMIT),
    getLatestAnnouncements(DASHBOARD_PANEL_LIMIT),
    getOpenProgramTag(),
  ]);

  return {
    stats,
    schedule,
    announcements,
    openProgramTag,
  };
}
