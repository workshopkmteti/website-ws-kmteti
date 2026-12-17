import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { registerCompetitionAction } from "@/actions/competition";
import { createSupabaseQueryMock } from "@/__tests__/helpers/supabaseQueryMock";

const db = createSupabaseQueryMock();
const getUser = vi.fn();
const { revalidatePath, redirect } = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  redirect: vi.fn(() => { throw new Error("NEXT_REDIRECT"); }),
}));

vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { getUser }, from: db.from }),
}));

const competition = {
  id: "competition-1",
  due_at: "2026-12-20T12:00:00+07:00",
  register_href: "https://example.com/robotics",
};

function registrationForm(slug = "robotics") {
  const form = new FormData();
  form.set("slug", slug);
  form.set("user_id", "someone-else");
  form.set("register_href", "https://example.com/forged");
  return form;
}

describe("registerCompetitionAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-17T12:00:00+07:00"));
    db.reset();
    db.setTable("competitions", competition);
    getUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
  });

  afterEach(() => vi.useRealTimers());

  it("rejects an invalid competition slug", async () => {
    expect(await registerCompetitionAction(registrationForm("../admin"))).toMatchObject({ ok: false });
    expect(db.callsFor("competitions", "select")).toHaveLength(0);
  });

  it("requires a signed-in user", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    expect(await registerCompetitionAction(registrationForm())).toMatchObject({ ok: false });
    expect(db.callsFor("competition_registrations", "upsert")).toHaveLength(0);
  });

  it("rejects a missing competition", async () => {
    db.setTable("competitions", []);
    expect(await registerCompetitionAction(registrationForm())).toMatchObject({ ok: false });
    expect(db.callsFor("competition_registrations", "upsert")).toHaveLength(0);
  });

  it.each([
    { ...competition, due_at: "2026-12-17T12:00:00+07:00" },
    { ...competition, register_href: null },
    { ...competition, register_href: "javascript:alert(1)" },
  ])("rejects unavailable registration for %o", async (row) => {
    db.setTable("competitions", row);
    expect(await registerCompetitionAction(registrationForm())).toMatchObject({ ok: false });
    expect(db.callsFor("competition_registrations", "upsert")).toHaveLength(0);
  });

  it("records an idempotent registration for the current user and opens the configured link", async () => {
    await expect(registerCompetitionAction(registrationForm())).rejects.toThrow("NEXT_REDIRECT");
    expect(db.callsFor("competitions", "eq")).toEqual([
      { table: "competitions", method: "eq", args: ["slug", "robotics"] },
    ]);
    expect(db.callsFor("competition_registrations", "upsert")[0]?.args).toEqual([
      { competition_id: "competition-1", user_id: "user-1" },
      { onConflict: "competition_id,user_id", ignoreDuplicates: true },
    ]);
    expect(revalidatePath).toHaveBeenCalledWith("/competition");
    expect(revalidatePath).toHaveBeenCalledWith("/competition/robotics");
    expect(redirect).toHaveBeenCalledWith(competition.register_href);
  });

  it("reports a failed write without navigating away", async () => {
    db.failTable("competition_registrations", "could not register");
    expect(await registerCompetitionAction(registrationForm())).toMatchObject({ ok: false });
    expect(redirect).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
