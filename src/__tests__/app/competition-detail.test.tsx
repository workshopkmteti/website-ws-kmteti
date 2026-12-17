import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CompetitionDetailPage from "@/app/competition/[id]/page";
import { getCompetitionDetail } from "@/lib/queries/competitions";
import type { CompetitionDetail } from "@/features/competition/summary";

vi.mock("@/lib/queries/competitions", () => ({ getCompetitionDetail: vi.fn() }));

const competition: CompetitionDetail = {
  slug: "robotics",
  title: "Robotics Challenge",
  event: "TETI Week",
  dueAt: "2026-12-20T22:00:00+07:00",
  status: "Registered",
  about: "Build an autonomous robot.",
  guidebookUrl: "https://drive.google.com/file/d/123/view?usp=sharing",
};

const detail = (id: string) => CompetitionDetailPage({ params: Promise.resolve({ id }) });

describe("CompetitionDetailPage", () => {
  beforeEach(() => {
    vi.mocked(getCompetitionDetail).mockResolvedValue(competition);
  });

  it("renders the competition matched by the route slug and its guidebook", async () => {
    render(await detail("robotics"));
    expect(getCompetitionDetail).toHaveBeenCalledWith("robotics");
    expect(screen.getByRole("heading", { name: "Robotics Challenge" })).toBeInTheDocument();
    expect(screen.getByText(competition.about)).toBeInTheDocument();
    expect(screen.getByText("Registered")).toBeInTheDocument();
    expect(screen.getByTitle("Guidebook preview")).toHaveAttribute(
      "src",
      "https://drive.google.com/file/d/123/preview",
    );
    expect(screen.getByRole("link", { name: "Open in new tab" })).toHaveAttribute(
      "href",
      competition.guidebookUrl,
    );
  });

  it("displays an empty state when the description and guidebook are unavailable", async () => {
    vi.mocked(getCompetitionDetail).mockResolvedValue({ ...competition, about: "", guidebookUrl: null });
    render(await detail("robotics"));
    expect(screen.getByText("No competition description available.")).toBeInTheDocument();
    expect(screen.queryByTitle("Guidebook preview")).not.toBeInTheDocument();
  });

  it("displays a closed competition and omits placeholder submission tools", async () => {
    vi.mocked(getCompetitionDetail).mockResolvedValue({
      ...competition,
      status: "Closed",
      dueAt: "2026-01-01T00:00:00+07:00",
    });
    render(await detail("robotics"));
    expect(screen.getAllByText("Closed")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /submit/i })).not.toBeInTheDocument();
  });

  it("returns a not found response for an unknown slug", async () => {
    vi.mocked(getCompetitionDetail).mockResolvedValue(null);
    await expect(detail("missing")).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });
});
