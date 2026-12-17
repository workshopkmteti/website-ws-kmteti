import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TeamMatchPage from "@/app/team-match/page";
import type { AvailableTeam, Team } from "@/features/team-match/types";

type MockProps = { children?: ReactNode } & Record<string, unknown>;

const mockGetCurrentUserSummary = vi.fn();
const mockGetTeamMatchData = vi.fn();
const mockCreateTeamAction = vi.fn();
const mockJoinTeamAction = vi.fn();
const mockLeaveTeamAction = vi.fn();
const mockUpdateTeamDetailsAction = vi.fn();

vi.mock("@/lib/queries/lms", () => ({
  getCurrentUserSummary: () => mockGetCurrentUserSummary(),
}));

vi.mock("@/lib/queries/team-match", () => ({
  getTeamMatchData: () => mockGetTeamMatchData(),
}));

vi.mock("@/actions/team-match", () => ({
  createTeamAction: (...args: unknown[]) => mockCreateTeamAction(...args),
  joinTeamAction: (...args: unknown[]) => mockJoinTeamAction(...args),
  leaveTeamAction: (...args: unknown[]) => mockLeaveTeamAction(...args),
  updateTeamDetailsAction: (...args: unknown[]) => mockUpdateTeamDetailsAction(...args),
}));

vi.mock("framer-motion", async () => {
  const actual = await vi.importActual<typeof import("framer-motion")>("framer-motion");
  return {
    ...actual,
    motion: {
      ...actual.motion,
      ellipse: ({ children, ...props }: MockProps) => <ellipse {...props}>{children}</ellipse>,
      circle: ({ children, ...props }: MockProps) => <circle {...props}>{children}</circle>,
      div: ({ children, ...props }: MockProps) => <div {...props}>{children}</div>,
    },
    AnimatePresence: ({ children }: MockProps) => <>{children}</>,
  };
});

const SAMPLE_TEAMS: AvailableTeam[] = [
  { id: "t-kmt", name: "KMTETI SPECIAL TEAM", code: "KMT999", membersCount: 2, maxMembers: 3 },
  { id: "t-ai", name: "AI RESEARCH TEAM", code: "XXX888", membersCount: 2, maxMembers: 3 },
  { id: "t-web", name: "WEB DEV TEAM", code: "XXX990", membersCount: 1, maxMembers: 3 },
  { id: "t-sec", name: "CYBER SECURITY TEAM", code: "XXX999", membersCount: 3, maxMembers: 3 },
  { id: "t-game", name: "GAME DEV TEAM", code: "YYY888", membersCount: 3, maxMembers: 3 },
  { id: "t-robo", name: "ROBOTICS TEAM", code: "YYY998", membersCount: 2, maxMembers: 3 },
];

async function renderTeamMatchPage() {
  const page = await TeamMatchPage();
  return render(page);
}

describe("Team Match Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetCurrentUserSummary.mockResolvedValue({ name: "Alya Putri", role: "Peserta" });
    mockGetTeamMatchData.mockResolvedValue({ teams: SAMPLE_TEAMS, currentTeam: null });
    mockCreateTeamAction.mockImplementation(async (name: string) => ({
      ok: true,
      data: {
        id: "team-created",
        name: `${name.trim().toUpperCase()}'S TEAM`,
        code: "ABC123",
        leaderId: "user-1",
        leader: "Alya Putri",
        members: [],
        isLeader: true,
      } satisfies Team,
    }));
    mockJoinTeamAction.mockImplementation(async (code: string) => {
      const target = SAMPLE_TEAMS.find((team) => team.code === code.toUpperCase());
      return {
        ok: true,
        data: {
          id: target?.id ?? "team-joined",
          name: target?.name ?? "AI RESEARCH TEAM",
          code: code.toUpperCase(),
          leaderId: "leader-other",
          leader: "David Miller",
          members: ["Emma Watson", "Alya Putri"],
          isLeader: false,
        } satisfies Team,
      };
    });
    mockLeaveTeamAction.mockResolvedValue({
      ok: true,
      data: { action: "left", teamCode: "XXX888" },
    });
    mockUpdateTeamDetailsAction.mockImplementation(
      async (teamId: string, leader: string, members: string[]) => ({
        ok: true,
        data: {
          id: teamId,
          name: "SPECTRA'S TEAM",
          code: "ABC123",
          leaderId: "user-1",
          leader,
          members,
          isLeader: true,
        } satisfies Team,
      }),
    );
  });

  it("renders the header and main layout initially", async () => {
    await renderTeamMatchPage();

    expect(screen.getByRole("img", { name: /workshop kmteti ft ugm/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /create \/ join team/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /team availability/i })).toBeInTheDocument();
    expect(screen.getByText("Create Team")).toBeInTheDocument();
    expect(screen.getByText("Join Team")).toBeInTheDocument();
  });

  it("renders the active team immediately when the user already belongs to a team in the database", async () => {
    mockGetTeamMatchData.mockResolvedValue({
      teams: SAMPLE_TEAMS,
      currentTeam: {
        id: "t-ai",
        name: "AI RESEARCH TEAM",
        code: "XXX888",
        leaderId: "leader-other",
        leader: "David Miller",
        members: ["Alya Putri"],
        isLeader: false,
      },
    });

    await renderTeamMatchPage();

    expect(screen.getByRole("heading", { name: /your team/i })).toBeInTheDocument();
    expect(screen.getByText(/XXX888/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /leave team/i })).toBeInTheDocument();
  });

  it("shows an empty state in the availability modal when no teams exist yet", async () => {
    mockGetTeamMatchData.mockResolvedValue({ teams: [], currentTeam: null });

    await renderTeamMatchPage();

    fireEvent.click(screen.getByRole("button", { name: /check/i }));

    expect(screen.getByText(/no teams available yet/i)).toBeInTheDocument();
  });

  it("allows the user to check team availability and open the popup modal", async () => {
    await renderTeamMatchPage();

    const checkButton = screen.getByRole("button", { name: /check/i });
    fireEvent.click(checkButton);

    const modalHeadings = screen.getAllByRole("heading", { name: /team availability/i });
    expect(modalHeadings.length).toBeGreaterThan(1);

    expect(screen.getByText(/XXX999/i)).toBeInTheDocument();
    expect(screen.getByText(/XXX888/i)).toBeInTheDocument();
    expect(screen.getByText(/XXX990/i)).toBeInTheDocument();
    expect(screen.getByText(/YYY998/i)).toBeInTheDocument();
    expect(screen.getByText(/YYY888/i)).toBeInTheDocument();
    expect(screen.getByText(/KMT999/i)).toBeInTheDocument();

    expect(screen.getAllByText("3/3 Full").length).toBe(2);
    expect(screen.getAllByText("2/3").length).toBe(3);
    expect(screen.getAllByText("1/3").length).toBe(1);
  });

  it("can select a team from the popup list and click NEXT to transition to the team dashboard", async () => {
    await renderTeamMatchPage();

    fireEvent.click(screen.getByRole("button", { name: /check/i }));
    fireEvent.click(screen.getByText(/XXX888/i));
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    fireEvent.click(screen.getByRole("button", { name: /confirm/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /your team/i })).toBeInTheDocument();
    });
    expect(mockJoinTeamAction).toHaveBeenCalledWith("XXX888");
    expect(screen.getByText(/XXX888/i)).toBeInTheDocument();
  });

  it("can fill the Create Team form and transition to YOUR TEAM page with a generated code", async () => {
    await renderTeamMatchPage();

    const createInput = screen.getByPlaceholderText(/enter your team name/i);
    fireEvent.change(createInput, { target: { value: "Aether Team" } });

    fireEvent.click(screen.getByRole("button", { name: /^create$/i }));
    fireEvent.click(screen.getByRole("button", { name: /confirm/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /your team/i })).toBeInTheDocument();
    });
    expect(mockCreateTeamAction).toHaveBeenCalledWith("Aether Team");
    expect(screen.getByRole("heading", { name: /AETHER TEAM'S TEAM/i })).toBeInTheDocument();
  });

  it("can fill the Join Team form and transition to YOUR TEAM page showing the team code", async () => {
    await renderTeamMatchPage();

    const joinInput = screen.getByPlaceholderText(/enter your team code/i);
    fireEvent.change(joinInput, { target: { value: "KMT999" } });

    fireEvent.click(screen.getByRole("button", { name: /^join$/i }));
    fireEvent.click(screen.getByRole("button", { name: /confirm/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /your team/i })).toBeInTheDocument();
    });
    expect(mockJoinTeamAction).toHaveBeenCalledWith("KMT999");
    expect(screen.getByText(/KMT999/i)).toBeInTheDocument();
  });

  it("allows filling and submitting leader/member details inside the YOUR TEAM dashboard", async () => {
    await renderTeamMatchPage();

    const createInput = screen.getByPlaceholderText(/enter your team name/i);
    fireEvent.change(createInput, { target: { value: "Spectra" } });
    fireEvent.click(screen.getByRole("button", { name: /^create$/i }));
    fireEvent.click(screen.getByRole("button", { name: /confirm/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/leader's name/i)).toBeInTheDocument();
    });

    const leaderInput = screen.getByLabelText(/leader's name/i);
    fireEvent.change(leaderInput, { target: { value: "Alya Putri" } });

    const memberInputs = screen.getAllByLabelText(/member/i);
    expect(memberInputs.length).toBe(2);

    fireEvent.change(memberInputs[0], { target: { value: "Budi Santoso" } });
    fireEvent.change(memberInputs[1], { target: { value: "Citra Dewi" } });

    fireEvent.click(screen.getByRole("button", { name: /submit your work/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /create \/ join team/i })).toBeInTheDocument();
    });
    expect(mockUpdateTeamDetailsAction).toHaveBeenCalledWith("team-created", "Alya Putri", [
      "Budi Santoso",
      "Citra Dewi",
    ]);
  });

  it("shows an error when trying to create a team with an invalid name", async () => {
    await renderTeamMatchPage();

    const createInput = screen.getByPlaceholderText(/enter your team name/i);
    fireEvent.change(createInput, { target: { value: "ab" } });

    fireEvent.click(screen.getByRole("button", { name: /^create$/i }));

    expect(screen.getByText(/team name must be between 3 and 25 characters/i)).toBeInTheDocument();
    expect(mockCreateTeamAction).not.toHaveBeenCalled();
  });

  it("shows an error when trying to join with an invalid code format", async () => {
    await renderTeamMatchPage();

    const joinInput = screen.getByPlaceholderText(/enter your team code/i);
    fireEvent.change(joinInput, { target: { value: "123XYZ" } });

    fireEvent.click(screen.getByRole("button", { name: /^join$/i }));

    expect(screen.getByText(/team code must be 3 letters followed by 3 numbers/i)).toBeInTheDocument();
    expect(mockJoinTeamAction).not.toHaveBeenCalled();
  });

  it("shows an error when trying to join an unregistered team code", async () => {
    await renderTeamMatchPage();

    const joinInput = screen.getByPlaceholderText(/enter your team code/i);
    fireEvent.change(joinInput, { target: { value: "ZZZ999" } });

    fireEvent.click(screen.getByRole("button", { name: /^join$/i }));

    expect(screen.getByText(/team code not found/i)).toBeInTheDocument();
  });

  it("shows an error when trying to join a team that is already full", async () => {
    await renderTeamMatchPage();

    const joinInput = screen.getByPlaceholderText(/enter your team code/i);
    fireEvent.change(joinInput, { target: { value: "XXX999" } });

    fireEvent.click(screen.getByRole("button", { name: /^join$/i }));

    expect(screen.getByText(/this team is already full/i)).toBeInTheDocument();
  });

  it("surfaces server-side full-team rejection after confirmation", async () => {
    mockJoinTeamAction.mockResolvedValueOnce({
      ok: false,
      error: "This team is already full.",
    });

    await renderTeamMatchPage();

    fireEvent.change(screen.getByPlaceholderText(/enter your team code/i), {
      target: { value: "XXX888" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^join$/i }));
    fireEvent.click(screen.getByRole("button", { name: /confirm/i }));

    await waitFor(() => {
      expect(screen.getByText(/this team is already full/i)).toBeInTheDocument();
    });
  });

  it("allows cancelling the create/join team confirmation dialog", async () => {
    await renderTeamMatchPage();

    const createInput = screen.getByPlaceholderText(/enter your team name/i);
    fireEvent.change(createInput, { target: { value: "Cancel Team" } });

    fireEvent.click(screen.getByRole("button", { name: /^create$/i }));

    expect(screen.getByText(/Are you sure you want to create the team/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));

    expect(screen.queryByText(/Are you sure you want to create the team/i)).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /create \/ join team/i })).toBeInTheDocument();
  });

  it("allows a leader to disband the team from the dashboard", async () => {
    mockLeaveTeamAction.mockResolvedValueOnce({
      ok: true,
      data: { action: "disbanded", teamCode: "ABC123" },
    });

    await renderTeamMatchPage();

    const createInput = screen.getByPlaceholderText(/enter your team name/i);
    fireEvent.change(createInput, { target: { value: "Disband Team Test" } });
    fireEvent.click(screen.getByRole("button", { name: /^create$/i }));
    fireEvent.click(screen.getByRole("button", { name: /confirm/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /disband team/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /disband team/i }));
    expect(screen.getByText(/Are you sure you want to disband the team/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /confirm/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /create \/ join team/i })).toBeInTheDocument();
    });
    expect(mockLeaveTeamAction).toHaveBeenCalledTimes(1);
  });

  it("allows a member to leave the team from the dashboard", async () => {
    await renderTeamMatchPage();

    const joinInput = screen.getByPlaceholderText(/enter your team code/i);
    fireEvent.change(joinInput, { target: { value: "XXX888" } });
    fireEvent.click(screen.getByRole("button", { name: /^join$/i }));
    fireEvent.click(screen.getByRole("button", { name: /confirm/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /leave team/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /leave team/i }));
    expect(screen.getByText(/Are you sure you want to leave the team/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /confirm/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /create \/ join team/i })).toBeInTheDocument();
    });
    expect(mockLeaveTeamAction).toHaveBeenCalledTimes(1);
  });
});
