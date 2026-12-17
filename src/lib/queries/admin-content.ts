import type { AdminContentData } from "@/features/admin-content/types";
import { programLabel } from "@/features/programs/label";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function getAdminContentData(): Promise<{ data: AdminContentData } | { error: string }> {
  const gate = await requireAdmin();
  if ("error" in gate) return gate;

  const admin = createSupabaseAdminClient();
  const [programs, sessions, announcements] = await Promise.all([
    admin.from("programs")
      .select("id, tag, title, description, schedule, prerequisites, whatsapp_group_url, is_open")
      .order("tag")
      .order("title"),
    admin.from("session_schedules")
      .select("id, program_title, session_number, title, session_date, start_time, end_time, mode, meet_url")
      .order("program_title")
      .order("session_number"),
    admin.from("announcements").select("id, title, body").order("created_at", { ascending: false }),
  ]);

  if (programs.error || sessions.error || announcements.error) {
    return { error: "Gagal memuat konten." };
  }

  return { data: {
    programs: programs.data,
    sessions: sessions.data,
    announcements: announcements.data,
  } };
}

export async function hasProgramLabel(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  label: string,
): Promise<boolean> {
  const { data } = await admin.from("programs").select("tag, title");
  return data?.some((program) => programLabel(program) === label) ?? false;
}
