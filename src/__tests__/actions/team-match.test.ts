import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createTeamAction,
  joinTeamAction,
  leaveTeamAction,
  updateTeamDetailsAction,
} from "@/actions/team-match";

const mockGetUser = vi.fn();
const mockFrom = vi.fn();
const mockRevalidatePath = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: mockFrom,
  })),
}));

describe("team-match server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "alya@ugm.ac.id" } },
      error: null,
    });
  });

  describe("createTeamAction", () => {
    it("rejects invalid team names before touching Supabase", async () => {
      const result = await createTeamAction("ab");

      expect(result).toEqual({
        ok: false,
        error: "Team name must be between 3 and 25 characters.",
      });
      expect(mockFrom).not.toHaveBeenCalled();
    });

    it("requires authentication", async () => {
      mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

      const result = await createTeamAction("Aether");

      expect(result).toEqual({ ok: false, error: "Unauthorized" });
    });

    it("rejects when user already belongs to an active team", async () => {
      mockFrom.mockReturnValueOnce({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: { team_id: "team-existing" }, error: null }),
          }),
        }),
      });

      const result = await createTeamAction("Aether");

      expect(result).toEqual({ ok: false, error: "You are already in a team." });
    });

    it("rejects duplicate team names case-insensitively", async () => {
      mockFrom
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        })
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { full_name: "Alya Putri" }, error: null }),
            }),
          }),
        })
        .mockReturnValueOnce({
          select: async () => ({
            data: [{ name: "AETHER'S TEAM", code: "ABC123" }],
            error: null,
          }),
        });

      const result = await createTeamAction("aether");

      expect(result).toEqual({
        ok: false,
        error: "A team with this name already exists.",
      });
    });

    it("creates a team with a generated 6-char code and leader details", async () => {
      const insertSpy = vi.fn().mockReturnValue({
        select: () => ({
          single: async () => ({
            data: {
              id: "team-new",
              name: "AETHER'S TEAM",
              code: "KMT123",
              leader_id: "user-1",
              leader_name: "Alya Putri",
            },
            error: null,
          }),
        }),
      });

      mockFrom
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        })
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { full_name: "Alya Putri" }, error: null }),
            }),
          }),
        })
        .mockReturnValueOnce({
          select: async () => ({ data: [], error: null }),
        })
        .mockReturnValueOnce({
          insert: insertSpy,
        });

      const result = await createTeamAction("Aether");

      expect(result.ok).toBe(true);
      expect(result.data).toMatchObject({
        id: "team-new",
        name: "AETHER'S TEAM",
        code: "KMT123",
        leaderId: "user-1",
        leader: "Alya Putri",
        members: [],
        isLeader: true,
      });
      expect(insertSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "AETHER'S TEAM",
          leader_id: "user-1",
          leader_name: "Alya Putri",
          code: expect.stringMatching(/^[A-Z]{3}\d{3}$/),
        }),
      );
      expect(mockRevalidatePath).toHaveBeenCalledWith("/team-match");
    });
  });

  describe("joinTeamAction", () => {
    it("rejects malformed team codes", async () => {
      const result = await joinTeamAction("123XYZ");

      expect(result).toEqual({
        ok: false,
        error: "Team code must be 3 letters followed by 3 numbers (e.g. ABC123).",
      });
      expect(mockFrom).not.toHaveBeenCalled();
    });

    it("returns Team code not found when no team matches", async () => {
      mockFrom
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        })
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        });

      const result = await joinTeamAction("ZZZ999");

      expect(result).toEqual({ ok: false, error: "Team code not found." });
    });

    it("enforces the 3-member maximum capacity on the server", async () => {
      mockFrom
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        })
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: "team-full",
                  name: "CYBER SECURITY TEAM",
                  code: "XXX999",
                  leader_id: "leader-1",
                  leader_name: "Alice Cooper",
                  team_members: [
                    { user_id: "leader-1", role: "leader", display_name: "Alice Cooper" },
                    { user_id: "m-1", role: "member", display_name: "Bob Smith" },
                    { user_id: "m-2", role: "member", display_name: "Charlie Brown" },
                  ],
                },
                error: null,
              }),
            }),
          }),
        });

      const result = await joinTeamAction("XXX999");

      expect(result).toEqual({ ok: false, error: "This team is already full." });
    });

    it("maps database trigger capacity errors to a clear message", async () => {
      mockFrom
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        })
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: "team-race",
                  name: "AI RESEARCH TEAM",
                  code: "XXX888",
                  leader_id: "leader-1",
                  leader_name: "David Miller",
                  team_members: [
                    { user_id: "leader-1", role: "leader", display_name: "David Miller" },
                    { user_id: "m-1", role: "member", display_name: "Emma Watson" },
                  ],
                },
                error: null,
              }),
            }),
          }),
        })
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { full_name: "Alya Putri" }, error: null }),
            }),
          }),
        })
        .mockReturnValueOnce({
          insert: async () => ({
            error: { code: "P0001", message: "This team is already full." },
          }),
        });

      const result = await joinTeamAction("XXX888");

      expect(result).toEqual({ ok: false, error: "This team is already full." });
    });

    it("joins an available team and returns updated team state", async () => {
      const insertSpy = vi.fn().mockResolvedValue({ error: null });

      mockFrom
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        })
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: "team-open",
                  name: "AI RESEARCH TEAM",
                  code: "XXX888",
                  leader_id: "leader-1",
                  leader_name: "David Miller",
                  team_members: [
                    {
                      user_id: "leader-1",
                      role: "leader",
                      display_name: "David Miller",
                      joined_at: "2026-01-01T00:00:00Z",
                    },
                    {
                      user_id: "m-1",
                      role: "member",
                      display_name: "Emma Watson",
                      joined_at: "2026-01-02T00:00:00Z",
                    },
                  ],
                },
                error: null,
              }),
            }),
          }),
        })
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { full_name: "Alya Putri" }, error: null }),
            }),
          }),
        })
        .mockReturnValueOnce({
          insert: insertSpy,
        });

      const result = await joinTeamAction("xxx888");

      expect(result.ok).toBe(true);
      expect(result.data).toMatchObject({
        id: "team-open",
        name: "AI RESEARCH TEAM",
        code: "XXX888",
        leader: "David Miller",
        members: ["Emma Watson", "Alya Putri"],
        isLeader: false,
      });
      expect(insertSpy).toHaveBeenCalledWith({
        team_id: "team-open",
        user_id: "user-1",
        role: "member",
        display_name: "Alya Putri",
      });
      expect(mockRevalidatePath).toHaveBeenCalledWith("/team-match");
    });
  });

  describe("leaveTeamAction", () => {
    it("disbands the team when called by the leader", async () => {
      const deleteEqLeader = vi.fn().mockResolvedValue({ error: null });
      const deleteEqId = vi.fn().mockReturnValue({ eq: deleteEqLeader });

      mockFrom
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { team_id: "team-1", role: "leader" }, error: null }),
            }),
          }),
        })
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { id: "team-1", code: "ABC123", leader_id: "user-1" },
                error: null,
              }),
            }),
          }),
        })
        .mockReturnValueOnce({
          delete: () => ({ eq: deleteEqId }),
        });

      const result = await leaveTeamAction();

      expect(result).toEqual({
        ok: true,
        data: { action: "disbanded", teamCode: "ABC123" },
      });
      expect(deleteEqId).toHaveBeenCalledWith("id", "team-1");
      expect(deleteEqLeader).toHaveBeenCalledWith("leader_id", "user-1");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/team-match");
    });

    it("removes only the member row when called by a non-leader member", async () => {
      const deleteEqUser = vi.fn().mockResolvedValue({ error: null });
      const deleteEqTeam = vi.fn().mockReturnValue({ eq: deleteEqUser });

      mockFrom
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { team_id: "team-2", role: "member" }, error: null }),
            }),
          }),
        })
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { id: "team-2", code: "XXX888", leader_id: "leader-2" },
                error: null,
              }),
            }),
          }),
        })
        .mockReturnValueOnce({
          delete: () => ({ eq: deleteEqTeam }),
        });

      const result = await leaveTeamAction();

      expect(result).toEqual({
        ok: true,
        data: { action: "left", teamCode: "XXX888" },
      });
      expect(deleteEqTeam).toHaveBeenCalledWith("team_id", "team-2");
      expect(deleteEqUser).toHaveBeenCalledWith("user_id", "user-1");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/team-match");
    });

    it("returns an error when the user is not in any team", async () => {
      mockFrom
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        })
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        });

      const result = await leaveTeamAction();

      expect(result).toEqual({ ok: false, error: "You are not currently in a team." });
    });
  });

  describe("updateTeamDetailsAction", () => {
    it("updates leader and member display names for the team leader", async () => {
      const teamUpdateEq = vi.fn().mockResolvedValue({ error: null });
      const memberUpdateEqUser = vi.fn().mockResolvedValue({ error: null });
      const memberUpdateEqTeam = vi.fn().mockReturnValue({ eq: memberUpdateEqUser });

      mockFrom
        .mockReturnValueOnce({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: "team-1",
                  name: "SPECTRA'S TEAM",
                  code: "SPC100",
                  leader_id: "user-1",
                  leader_name: "Alya",
                  team_members: [
                    { user_id: "user-1", role: "leader", display_name: "Alya", joined_at: "2026-01-01T00:00:00Z" },
                    { user_id: "user-2", role: "member", display_name: "Budi", joined_at: "2026-01-02T00:00:00Z" },
                  ],
                },
                error: null,
              }),
            }),
          }),
        })
        .mockReturnValueOnce({
          update: () => ({ eq: teamUpdateEq }),
        })
        .mockReturnValueOnce({
          update: () => ({ eq: memberUpdateEqTeam }),
        })
        .mockReturnValueOnce({
          update: () => ({ eq: memberUpdateEqTeam }),
        });

      const result = await updateTeamDetailsAction("team-1", "Alya Putri", ["Budi Santoso", ""]);

      expect(result.ok).toBe(true);
      expect(result.data?.leader).toBe("Alya Putri");
      expect(result.data?.members).toEqual(["Budi Santoso"]);
      expect(mockRevalidatePath).toHaveBeenCalledWith("/team-match");
    });
  });
});
