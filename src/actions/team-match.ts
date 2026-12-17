"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  formatTeamName,
  generateTeamCode,
  isTeamFull,
  normalizeTeamCode,
  toTeam,
  validateTeamCode,
  validateTeamName,
  type TeamMemberRow,
  type TeamRow,
} from "@/features/team-match/logic";
import type { Team } from "@/features/team-match/types";
import type { ActionResult } from "@/types/backend";

const MAX_CODE_GENERATION_ATTEMPTS = 12;

type SupabaseErrorLike = {
  code?: string;
  message: string;
};

async function resolveUserDisplayName(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
  email: string | undefined,
): Promise<string> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", userId)
    .maybeSingle();

  const fullName = typeof profile?.full_name === "string" ? profile.full_name.trim() : "";
  return fullName || email?.split("@")[0] || "Peserta";
}

function mapCreateTeamError(error: SupabaseErrorLike): string {
  const message = error.message.toLowerCase();
  if (error.code === "23505" && (message.includes("name") || message.includes("teams_name"))) {
    return "A team with this name already exists.";
  }
  if (error.code === "23505" && (message.includes("leader_id") || message.includes("user_id"))) {
    return "You are already in a team.";
  }
  return error.message;
}

function mapJoinTeamError(error: SupabaseErrorLike): string {
  const message = error.message.toLowerCase();
  if (message.includes("already full") || message.includes("full")) {
    return "This team is already full.";
  }
  if (error.code === "23505") {
    return "You are already in a team.";
  }
  return error.message;
}

export async function createTeamAction(rawName: string): Promise<ActionResult<Team>> {
  const validationError = validateTeamName(rawName);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: "Unauthorized" };
  }

  const { data: existingMembership } = await supabase
    .from("team_members")
    .select("team_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingMembership) {
    return { ok: false, error: "You are already in a team." };
  }

  const leaderName = await resolveUserDisplayName(supabase, user.id, user.email);
  const formattedName = formatTeamName(rawName);

  const { data: existingTeams, error: teamsError } = await supabase
    .from("teams")
    .select("name, code");

  if (teamsError) {
    return { ok: false, error: teamsError.message };
  }

  const teamRows = (existingTeams ?? []) as Array<{ name: string; code: string }>;
  const nameTaken = teamRows.some((team) => team.name.toUpperCase() === formattedName);
  if (nameTaken) {
    return { ok: false, error: "A team with this name already exists." };
  }

  const usedCodes = new Set(teamRows.map((team) => team.code.toUpperCase()));
  let code = "";
  for (let attempt = 0; attempt < MAX_CODE_GENERATION_ATTEMPTS; attempt++) {
    const candidate = generateTeamCode();
    if (!usedCodes.has(candidate)) {
      code = candidate;
      break;
    }
  }

  if (!code) {
    return { ok: false, error: "Failed to generate a unique team code. Please try again." };
  }

  const { data: inserted, error: insertError } = await supabase
    .from("teams")
    .insert({
      name: formattedName,
      code,
      leader_id: user.id,
      leader_name: leaderName,
    })
    .select("id, name, code, leader_id, leader_name")
    .single();

  if (insertError || !inserted) {
    return {
      ok: false,
      error: insertError ? mapCreateTeamError(insertError) : "Failed to create team.",
    };
  }

  revalidatePath("/team-match");

  const insertedTeam = inserted as Omit<TeamRow, "team_members">;
  return {
    ok: true,
    data: {
      id: insertedTeam.id,
      name: insertedTeam.name,
      code: insertedTeam.code,
      leaderId: insertedTeam.leader_id,
      leader: insertedTeam.leader_name,
      members: [],
      isLeader: true,
    },
  };
}

export async function joinTeamAction(rawCode: string): Promise<ActionResult<Team>> {
  const validationError = validateTeamCode(rawCode);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: "Unauthorized" };
  }

  const { data: existingMembership } = await supabase
    .from("team_members")
    .select("team_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingMembership) {
    return { ok: false, error: "You are already in a team." };
  }

  const normalizedCode = normalizeTeamCode(rawCode);
  const { data: teamData, error: teamError } = await supabase
    .from("teams")
    .select("id, name, code, leader_id, leader_name, team_members(user_id, role, display_name, joined_at)")
    .eq("code", normalizedCode)
    .maybeSingle();

  if (teamError) {
    return { ok: false, error: teamError.message };
  }

  const teamRow = teamData as TeamRow | null;
  if (!teamRow) {
    return { ok: false, error: "Team code not found." };
  }

  if (isTeamFull(teamRow)) {
    return { ok: false, error: "This team is already full." };
  }

  const displayName = await resolveUserDisplayName(supabase, user.id, user.email);

  const { error: insertError } = await supabase.from("team_members").insert({
    team_id: teamRow.id,
    user_id: user.id,
    role: "member",
    display_name: displayName,
  });

  if (insertError) {
    return { ok: false, error: mapJoinTeamError(insertError) };
  }

  revalidatePath("/team-match");

  const updatedRow: TeamRow = {
    ...teamRow,
    team_members: [
      ...(teamRow.team_members ?? []),
      {
        user_id: user.id,
        role: "member",
        display_name: displayName,
        joined_at: new Date().toISOString(),
      },
    ],
  };

  return {
    ok: true,
    data: toTeam(updatedRow, user.id),
  };
}

export async function leaveTeamAction(): Promise<
  ActionResult<{ action: "left" | "disbanded"; teamCode: string }>
> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: "Unauthorized" };
  }

  const { data: membership } = await supabase
    .from("team_members")
    .select("team_id, role")
    .eq("user_id", user.id)
    .maybeSingle();

  const teamLookup = membership?.team_id
    ? await supabase
        .from("teams")
        .select("id, code, leader_id")
        .eq("id", membership.team_id)
        .maybeSingle()
    : await supabase
        .from("teams")
        .select("id, code, leader_id")
        .eq("leader_id", user.id)
        .maybeSingle();

  const team = teamLookup.data as { id: string; code: string; leader_id: string } | null;
  if (!team) {
    return { ok: false, error: "You are not currently in a team." };
  }

  if (team.leader_id === user.id) {
    const { error } = await supabase
      .from("teams")
      .delete()
      .eq("id", team.id)
      .eq("leader_id", user.id);

    if (error) {
      return { ok: false, error: error.message };
    }

    revalidatePath("/team-match");
    return { ok: true, data: { action: "disbanded", teamCode: team.code } };
  }

  const { error } = await supabase
    .from("team_members")
    .delete()
    .eq("team_id", team.id)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/team-match");
  return { ok: true, data: { action: "left", teamCode: team.code } };
}

export async function updateTeamDetailsAction(
  teamId: string,
  leaderName: string,
  memberNames: string[],
): Promise<ActionResult<Team>> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: "Unauthorized" };
  }

  const { data: teamData, error: fetchError } = await supabase
    .from("teams")
    .select("id, name, code, leader_id, leader_name, team_members(user_id, role, display_name, joined_at)")
    .eq("id", teamId)
    .maybeSingle();

  if (fetchError) {
    return { ok: false, error: fetchError.message };
  }

  const teamRow = teamData as TeamRow | null;
  if (!teamRow) {
    return { ok: false, error: "Team not found." };
  }

  const members = (teamRow.team_members ?? []) as TeamMemberRow[];
  const isLeader = teamRow.leader_id === user.id;
  const isMember = members.some((member) => member.user_id === user.id);

  if (!isLeader && !isMember) {
    return { ok: false, error: "Unauthorized" };
  }

  const nonLeaderMembers = members
    .filter((member) => member.user_id !== teamRow.leader_id)
    .sort((a, b) => (a.joined_at ?? "").localeCompare(b.joined_at ?? ""));

  let nextLeaderName = teamRow.leader_name;
  const updatedMembers = [...members];

  if (isLeader) {
    const trimmedLeader = leaderName.trim();
    if (trimmedLeader) {
      nextLeaderName = trimmedLeader;
      const { error: teamUpdateError } = await supabase
        .from("teams")
        .update({ leader_name: trimmedLeader })
        .eq("id", teamRow.id);
      if (teamUpdateError) {
        return { ok: false, error: teamUpdateError.message };
      }

      const { error: leaderMemberError } = await supabase
        .from("team_members")
        .update({ display_name: trimmedLeader })
        .eq("team_id", teamRow.id)
        .eq("user_id", teamRow.leader_id);
      if (leaderMemberError) {
        return { ok: false, error: leaderMemberError.message };
      }
    }

    for (let i = 0; i < nonLeaderMembers.length; i++) {
      const nextName = memberNames[i]?.trim();
      if (!nextName) continue;
      const member = nonLeaderMembers[i];
      const { error: memberError } = await supabase
        .from("team_members")
        .update({ display_name: nextName })
        .eq("team_id", teamRow.id)
        .eq("user_id", member.user_id);
      if (memberError) {
        return { ok: false, error: memberError.message };
      }
      const idx = updatedMembers.findIndex((item) => item.user_id === member.user_id);
      if (idx >= 0) {
        updatedMembers[idx] = { ...updatedMembers[idx], display_name: nextName };
      }
    }
  } else {
    const ownIndex = nonLeaderMembers.findIndex((member) => member.user_id === user.id);
    const nextName = ownIndex >= 0 ? memberNames[ownIndex]?.trim() : "";
    if (nextName) {
      const { error: selfError } = await supabase
        .from("team_members")
        .update({ display_name: nextName })
        .eq("team_id", teamRow.id)
        .eq("user_id", user.id);
      if (selfError) {
        return { ok: false, error: selfError.message };
      }
      const idx = updatedMembers.findIndex((item) => item.user_id === user.id);
      if (idx >= 0) {
        updatedMembers[idx] = { ...updatedMembers[idx], display_name: nextName };
      }
    }
  }

  revalidatePath("/team-match");

  return {
    ok: true,
    data: toTeam(
      {
        ...teamRow,
        leader_name: nextLeaderName,
        team_members: updatedMembers,
      },
      user.id,
    ),
  };
}
