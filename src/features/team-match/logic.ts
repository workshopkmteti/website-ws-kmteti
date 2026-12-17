import type { AvailableTeam, Team } from "./types";

export const MAX_TEAM_MEMBERS = 3;
export const TEAM_NAME_MIN_LENGTH = 3;
export const TEAM_NAME_MAX_LENGTH = 25;

const TEAM_NAME_REGEX = /^[a-zA-Z0-9\s-]+$/;
const TEAM_CODE_REGEX = /^[a-zA-Z]{3}\d{3}$/;
const CODE_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const CODE_DIGITS = "0123456789";

export type TeamMemberRow = {
  id?: string;
  team_id?: string;
  user_id: string;
  role: "leader" | "member";
  display_name: string;
  joined_at?: string;
};

export type TeamRow = {
  id: string;
  name: string;
  code: string;
  leader_id: string;
  leader_name: string;
  team_members?: TeamMemberRow[] | null;
};

export function validateTeamName(rawName: string): string | null {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return "Team name cannot be empty.";
  }
  if (trimmed.length < TEAM_NAME_MIN_LENGTH || trimmed.length > TEAM_NAME_MAX_LENGTH) {
    return "Team name must be between 3 and 25 characters.";
  }
  if (!TEAM_NAME_REGEX.test(trimmed)) {
    return "Team name can only contain letters, numbers, spaces, and dashes.";
  }
  return null;
}

export function formatTeamName(rawName: string): string {
  return `${rawName.trim().toUpperCase()}'S TEAM`;
}

export function validateTeamCode(rawCode: string): string | null {
  const trimmed = rawCode.trim();
  if (!trimmed) {
    return "Team code cannot be empty.";
  }
  if (!TEAM_CODE_REGEX.test(trimmed)) {
    return "Team code must be 3 letters followed by 3 numbers (e.g. ABC123).";
  }
  return null;
}

export function normalizeTeamCode(rawCode: string): string {
  return rawCode.trim().toUpperCase();
}

export function generateTeamCode(random: () => number = Math.random): string {
  let code = "";
  for (let i = 0; i < 3; i++) {
    code += CODE_LETTERS.charAt(Math.floor(random() * CODE_LETTERS.length));
  }
  for (let i = 0; i < 3; i++) {
    code += CODE_DIGITS.charAt(Math.floor(random() * CODE_DIGITS.length));
  }
  return code;
}

function getNonLeaderMembers(row: Pick<TeamRow, "leader_id" | "team_members">): TeamMemberRow[] {
  const seen = new Set<string>([row.leader_id]);
  const members: TeamMemberRow[] = [];

  for (const member of row.team_members ?? []) {
    if (seen.has(member.user_id)) continue;
    seen.add(member.user_id);
    members.push(member);
  }

  return members.sort((a, b) => (a.joined_at ?? "").localeCompare(b.joined_at ?? ""));
}

export function countTeamMembers(row: Pick<TeamRow, "leader_id" | "team_members">): number {
  return 1 + getNonLeaderMembers(row).length;
}

export function isTeamFull(row: Pick<TeamRow, "leader_id" | "team_members">): boolean {
  return countTeamMembers(row) >= MAX_TEAM_MEMBERS;
}

export function toAvailableTeam(row: TeamRow): AvailableTeam {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    membersCount: countTeamMembers(row),
    maxMembers: MAX_TEAM_MEMBERS,
  };
}

export function toTeam(row: TeamRow, currentUserId: string | null): Team {
  const leaderMember = (row.team_members ?? []).find(
    (member) => member.user_id === row.leader_id || member.role === "leader",
  );
  const leader = row.leader_name.trim() || leaderMember?.display_name?.trim() || "";
  const members = getNonLeaderMembers(row).map((member) => member.display_name);

  return {
    id: row.id,
    name: row.name,
    code: row.code,
    leaderId: row.leader_id,
    leader,
    members,
    isLeader: currentUserId !== null && row.leader_id === currentUserId,
  };
}
