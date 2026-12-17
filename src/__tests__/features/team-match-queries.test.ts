import { beforeEach, describe, expect, it, vi } from "vitest";
import { getTeamMatchData } from "@/lib/queries/team-match";
import { createSupabaseQueryMock } from "../helpers/supabaseQueryMock";

const mockGetUser = vi.fn();
const supabase = createSupabaseQueryMock();

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: supabase.from,
  })),
}));

describe("getTeamMatchData", () => {
  beforeEach(() => {
    supabase.reset();
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
  });

  it("returns available teams with member counts and identifies the signed-in user's team", async () => {
    supabase.setTable("teams", [
      {
        id: "team-1",
        name: "AI RESEARCH TEAM",
        code: "XXX888",
        leader_id: "user-2",
        leader_name: "David Miller",
        team_members: [
          { user_id: "user-2", role: "leader", display_name: "David Miller", joined_at: "2026-01-01T00:00:00Z" },
          { user_id: "user-1", role: "member", display_name: "Alya Putri", joined_at: "2026-01-02T00:00:00Z" },
        ],
      },
      {
        id: "team-2",
        name: "CYBER SECURITY TEAM",
        code: "XXX999",
        leader_id: "user-3",
        leader_name: "Alice Cooper",
        team_members: [
          { user_id: "user-3", role: "leader", display_name: "Alice Cooper", joined_at: "2026-01-01T00:00:00Z" },
          { user_id: "user-4", role: "member", display_name: "Bob Smith", joined_at: "2026-01-02T00:00:00Z" },
          { user_id: "user-5", role: "member", display_name: "Charlie Brown", joined_at: "2026-01-03T00:00:00Z" },
        ],
      },
    ]);

    const data = await getTeamMatchData();

    expect(data.teams).toEqual([
      { id: "team-1", name: "AI RESEARCH TEAM", code: "XXX888", membersCount: 2, maxMembers: 3 },
      { id: "team-2", name: "CYBER SECURITY TEAM", code: "XXX999", membersCount: 3, maxMembers: 3 },
    ]);
    expect(data.currentTeam).toEqual({
      id: "team-1",
      name: "AI RESEARCH TEAM",
      code: "XXX888",
      leaderId: "user-2",
      leader: "David Miller",
      members: ["Alya Putri"],
      isLeader: false,
    });
  });

  it("marks isLeader true when the signed-in user leads the team", async () => {
    supabase.setTable("teams", [
      {
        id: "team-1",
        name: "AETHER'S TEAM",
        code: "ABC123",
        leader_id: "user-1",
        leader_name: "Alya Putri",
        team_members: [
          { user_id: "user-1", role: "leader", display_name: "Alya Putri", joined_at: "2026-01-01T00:00:00Z" },
        ],
      },
    ]);

    const data = await getTeamMatchData();

    expect(data.currentTeam?.isLeader).toBe(true);
    expect(data.currentTeam?.members).toEqual([]);
  });

  it("returns empty teams and null currentTeam when signed out", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    const data = await getTeamMatchData();

    expect(data).toEqual({ teams: [], currentTeam: null });
  });
});
