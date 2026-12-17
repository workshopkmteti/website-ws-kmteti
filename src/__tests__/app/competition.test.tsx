import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CompetitionPage from "@/app/competition/page";
import { registerCompetitionAction } from "@/actions/competition";
import { getCompetitions } from "@/lib/queries/competitions";
import type { CompetitionSummary } from "@/features/competition/summary";

vi.mock("@/lib/queries/competitions", () => ({ getCompetitions: vi.fn() }));
vi.mock("@/lib/queries/lms", () => ({
  getCurrentUserSummary: async () => ({ name: "Alya Rahma", role: "Peserta" }),
}));
vi.mock("@/actions/competition", () => ({ registerCompetitionAction: vi.fn() }));

const competitions: CompetitionSummary[] = [
  { slug: "robot", title: "Robotics Challenge", event: "TETI Week", status: "Ongoing", dueAt: "2026-12-21T22:00:00+07:00" },
  { slug: "web", title: "Web Summit", event: "TETI Week", status: "Registered", dueAt: "2026-12-22T22:00:00+07:00" },
  { slug: "design", title: "Design Sprint", event: "TETI Week", status: "Closed", dueAt: "2026-12-15T22:00:00+07:00" },
];

const renderPage = async () => render(await CompetitionPage());

describe("CompetitionPage", () => {
  beforeEach(() => {
    vi.mocked(getCompetitions).mockResolvedValue(competitions);
    vi.mocked(registerCompetitionAction).mockReset();
  });

  it("shows the participant name and lists the queried competitions by deadline", async () => {
    await renderPage();
    expect(screen.getByRole("heading", { name: /your competition, alya rahma!/i })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
      "Design Sprint", "Robotics Challenge", "Web Summit",
    ]);
  });

  it("submits the slug of the competition and displays an action error", async () => {
    vi.mocked(registerCompetitionAction).mockResolvedValue({
      ok: false,
      error: "Pendaftaran kompetisi sudah ditutup.",
    });
    await renderPage();
    const row = screen.getByText("Robotics Challenge").closest("details")!;
    fireEvent.click(within(row).getByRole("button", { name: "REGISTER" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Pendaftaran kompetisi sudah ditutup.");
    expect(vi.mocked(registerCompetitionAction).mock.calls[0]?.[0].get("slug")).toBe("robot");
  });

  it("links an existing registration to its competition detail", async () => {
    await renderPage();
    expect(screen.getByRole("link", { name: "GO TO COMPETITION" })).toHaveAttribute(
      "href",
      "/competition/web",
    );
  });

  it("filters by status", async () => {
    await renderPage();
    fireEvent.change(screen.getByLabelText("Filter"), { target: { value: "Closed" } });
    await waitFor(() =>
      expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1),
    );
    expect(screen.getByRole("heading", { name: "Design Sprint" })).toBeInTheDocument();
  });

  it("displays the empty state when the database returns no rows", async () => {
    vi.mocked(getCompetitions).mockResolvedValue([]);
    await renderPage();
    expect(screen.getByText("No competitions found.")).toBeInTheDocument();
  });

  it("displays the empty state when no competition matches", async () => {
    await renderPage();
    fireEvent.change(screen.getByPlaceholderText("Search"), { target: { value: "nothing" } });
    expect(screen.getByText("No competitions found.")).toBeInTheDocument();
  });
});
