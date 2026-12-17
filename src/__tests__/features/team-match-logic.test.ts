import { describe, expect, it } from "vitest";
import {
  MAX_TEAM_MEMBERS,
  countTeamMembers,
  formatTeamName,
  generateTeamCode,
  isTeamFull,
  normalizeTeamCode,
  toAvailableTeam,
  toTeam,
  validateTeamCode,
  validateTeamName,
  type TeamRow,
} from "@/features/team-match/logic";

describe("team-match logic", () => {
  describe("validateTeamName", () => {
    it("rejects empty names", () => {
      expect(validateTeamName("   ")).toBe("Team name cannot be empty.");
    });

    it("rejects names shorter than 3 or longer than 25 characters", () => {
      expect(validateTeamName("ab")).toBe("Team name must be between 3 and 25 characters.");
      expect(validateTeamName("a".repeat(26))).toBe("Team name must be between 3 and 25 characters.");
    });

    it("rejects names with unsupported characters", () => {
      expect(validateTeamName("Team @123!")).toBe(
        "Team name can only contain letters, numbers, spaces, and dashes.",
      );
    });

    it("accepts valid names with letters, numbers, spaces, and dashes", () => {
      expect(validateTeamName("Aether-Team 01")).toBeNull();
    });
  });

  describe("formatTeamName", () => {
    it("trims, uppercases, and appends 'S TEAM", () => {
      expect(formatTeamName("  Aether Team  ")).toBe("AETHER TEAM'S TEAM");
    });
  });

  describe("validateTeamCode and normalizeTeamCode", () => {
    it("rejects empty codes", () => {
      expect(validateTeamCode(" ")).toBe("Team code cannot be empty.");
    });

    it("rejects codes that do not match 3 letters followed by 3 digits", () => {
      expect(validateTeamCode("123XYZ")).toBe(
        "Team code must be 3 letters followed by 3 numbers (e.g. ABC123).",
      );
      expect(validateTeamCode("AB123")).toBe(
        "Team code must be 3 letters followed by 3 numbers (e.g. ABC123).",
      );
    });

    it("accepts and normalizes valid codes", () => {
      expect(validateTeamCode("kmt999")).toBeNull();
      expect(normalizeTeamCode(" kmt999 ")).toBe("KMT999");
    });
  });

  describe("generateTeamCode", () => {
    it("produces a 6-character code matching 3 uppercase letters and 3 digits", () => {
      const code = generateTeamCode();
      expect(code).toMatch(/^[A-Z]{3}\d{3}$/);
    });

    it("uses deterministic random provider when supplied", () => {
      expect(generateTeamCode(() => 0)).toBe("AAA000");
    });
  });

  describe("row mapping and capacity helpers", () => {
    const baseRow: TeamRow = {
      id: "team-1",
      name: "AI RESEARCH TEAM",
      code: "XXX888",
      leader_id: "user-leader",
      leader_name: "David Miller",
      team_members: [
        { user_id: "user-leader", role: "leader", display_name: "David Miller", joined_at: "2026-01-01T00:00:00Z" },
        { user_id: "user-member-2", role: "member", display_name: "Charlie Brown", joined_at: "2026-01-02T00:00:00Z" },
        { user_id: "user-member-1", role: "member", display_name: "Emma Watson", joined_at: "2026-01-01T12:00:00Z" },
      ],
    };

    it("counts leader plus distinct non-leader members accurately", () => {
      expect(countTeamMembers(baseRow)).toBe(3);
      expect(isTeamFull(baseRow)).toBe(true);
      expect(
        countTeamMembers({
          leader_id: "user-leader",
          team_members: [{ user_id: "user-leader", role: "leader", display_name: "David Miller" }],
        }),
      ).toBe(1);
      expect(
        isTeamFull({
          leader_id: "user-leader",
          team_members: [
            { user_id: "user-leader", role: "leader", display_name: "David Miller" },
            { user_id: "user-m1", role: "member", display_name: "Emma Watson" },
          ],
        }),
      ).toBe(false);
    });

    it("maps a team row to AvailableTeam", () => {
      expect(toAvailableTeam(baseRow)).toEqual({
        id: "team-1",
        name: "AI RESEARCH TEAM",
        code: "XXX888",
        membersCount: 3,
        maxMembers: MAX_TEAM_MEMBERS,
      });
    });

    it("maps a team row to Team with members ordered by joined_at and accurate isLeader flag", () => {
      const asLeader = toTeam(baseRow, "user-leader");
      expect(asLeader).toEqual({
        id: "team-1",
        name: "AI RESEARCH TEAM",
        code: "XXX888",
        leaderId: "user-leader",
        leader: "David Miller",
        members: ["Emma Watson", "Charlie Brown"],
        isLeader: true,
      });

      const asMember = toTeam(baseRow, "user-member-1");
      expect(asMember.isLeader).toBe(false);
    });
  });
});
