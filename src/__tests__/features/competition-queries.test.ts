import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getCompetitionDetail, getCompetitions } from "@/lib/queries/competitions";
import { createSupabaseQueryMock } from "@/__tests__/helpers/supabaseQueryMock";

const db = createSupabaseQueryMock();
const getUser = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { getUser }, from: db.from }),
}));

const competition = {
  slug: "robotics",
  title: "Robotics Challenge",
  event: "TETI Week",
  due_at: "2026-12-20T12:00:00+07:00",
  register_href: "https://example.com/register",
  about: "Build an autonomous robot.",
  guidebook_url: "https://example.com/guidebook.pdf",
  competition_registrations: [],
};

describe("competition queries", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-17T12:00:00+07:00"));
    db.reset();
    getUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
  });

  afterEach(() => vi.useRealTimers());

  it("derives competition status from the current user's embedded registrations", async () => {
    db.setTable("competitions", [
      competition,
      { ...competition, slug: "design", competition_registrations: [{ competition_id: "c-2" }] },
      { ...competition, slug: "security", due_at: "2026-12-16T12:00:00+07:00" },
    ]);

    expect(await getCompetitions()).toMatchObject([
      { slug: "robotics", status: "Ongoing" },
      { slug: "design", status: "Registered" },
      { slug: "security", status: "Closed" },
    ]);
    expect(db.callsFor("competitions", "eq")[0]?.args).toEqual([
      "competition_registrations.user_id",
      "user-1",
    ]);
  });

  it("returns an empty list when there are no competitions", async () => {
    expect(await getCompetitions()).toEqual([]);
  });

  it("keeps query errors distinct from an empty list", async () => {
    db.failTable("competitions", "unavailable");
    await expect(getCompetitions()).rejects.toThrow();
  });

  it("loads the detail for the route's competition slug", async () => {
    db.setTable("competitions", competition);
    expect(await getCompetitionDetail("robotics")).toMatchObject({
      slug: competition.slug,
      about: competition.about,
      guidebookUrl: competition.guidebook_url,
    });
    expect(db.callsFor("competitions", "eq")).toContainEqual({
      table: "competitions", method: "eq", args: ["slug", "robotics"],
    });
  });

  it("returns no detail for a missing competition", async () => {
    expect(await getCompetitionDetail("missing")).toBeNull();
  });

  it("does not query competitions for an anonymous visitor", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    expect(await getCompetitions()).toEqual([]);
    expect(db.callsFor("competitions", "select")).toHaveLength(0);
  });
});
