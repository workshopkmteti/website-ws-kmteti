import { createSupabaseServerClient } from "@/lib/supabase/server";
import { toAvailableTeam, toTeam, type TeamRow } from "@/features/team-match/logic";
import type { TeamMatchData } from "@/features/team-match/types";

const EMPTY_TEAM_MATCH_DATA: TeamMatchData = {
  teams: [],
  currentTeam: null,
};

export async function getTeamMatchData(): Promise<TeamMatchData> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return EMPTY_TEAM_MATCH_DATA;
    }

    const { data } = await supabase
      .from("teams")
      .select("id, name, code, leader_id, leader_name, team_members(user_id, role, display_name, joined_at)")
      .order("code", { ascending: true });

    const rows = (data ?? []) as TeamRow[];
    const teams = rows.map(toAvailableTeam);
    const activeRow =
      rows.find(
        (row) =>
          row.leader_id === user.id ||
          (row.team_members ?? []).some((member) => member.user_id === user.id),
      ) ?? null;

    return {
      teams,
      currentTeam: activeRow ? toTeam(activeRow, user.id) : null,
    };
  } catch {
    return EMPTY_TEAM_MATCH_DATA;
  }
}
