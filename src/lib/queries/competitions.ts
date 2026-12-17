import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getCompetitionStatus,
  validCompetitionHref,
  type CompetitionDetail,
  type CompetitionSummary,
} from "@/features/competition/summary";

const SUMMARY_COLUMNS = "slug, title, event, due_at, register_href, competition_registrations(competition_id)";

type CompetitionRow = {
  slug: string;
  title: string;
  event: string;
  due_at: string;
  register_href: string | null;
  competition_registrations: { competition_id: string }[];
};

type CompetitionDetailRow = CompetitionRow & {
  about: string;
  guidebook_url: string | null;
};

function toCompetitionSummary(row: CompetitionRow, now: number): CompetitionSummary {
  return {
    slug: row.slug,
    title: row.title,
    event: row.event,
    dueAt: row.due_at,
    status: getCompetitionStatus({
      dueAt: row.due_at,
      registerHref: validCompetitionHref(row.register_href),
      registered: row.competition_registrations.length > 0,
    }, now),
  };
}

export async function getCompetitions(): Promise<CompetitionSummary[]> {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("competitions")
    .select(SUMMARY_COLUMNS)
    .eq("competition_registrations.user_id", user.id)
    .order("due_at");

  if (error) throw new Error("Gagal memuat daftar kompetisi.", { cause: error });
  const now = Date.now();
  return (data as CompetitionRow[]).map((row) => toCompetitionSummary(row, now));
}

export async function getCompetitionDetail(slug: string): Promise<CompetitionDetail | null> {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("competitions")
    .select(`${SUMMARY_COLUMNS}, about, guidebook_url`)
    .eq("competition_registrations.user_id", user.id)
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw new Error("Gagal memuat detail kompetisi.", { cause: error });
  if (!data) return null;

  const row = data as CompetitionDetailRow;
  return {
    ...toCompetitionSummary(row, Date.now()),
    about: row.about,
    guidebookUrl: validCompetitionHref(row.guidebook_url),
  };
}

export async function getCompetitionRegistrationTarget(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  slug: string,
) {
  const { data, error } = await supabase
    .from("competitions")
    .select("id, due_at, register_href")
    .eq("slug", slug)
    .maybeSingle();

  return {
    data: data as ({ id: string } & Pick<CompetitionRow, "due_at" | "register_href">) | null,
    error,
  };
}
