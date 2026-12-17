import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MetadataRoute } from "next";
import { createSupabaseQueryMock } from "../helpers/supabaseQueryMock";

const supabase = createSupabaseQueryMock();
const createClient = vi.fn(async () => ({ from: supabase.from }));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: () => createClient(),
}));

const sitemapFiles = import.meta.glob<{
  default: () => Promise<MetadataRoute.Sitemap>;
}>("../../app/sitemap.ts");

async function loadSitemap() {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://workshop.example/");
  const load = sitemapFiles["../../app/sitemap.ts"];
  expect(load).toBeDefined();
  return (await load()).default;
}

beforeEach(() => {
  vi.clearAllMocks();
  supabase.reset();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("sitemap", () => {
  it("uses the newest program timestamp for the home entry", async () => {
    supabase.setTable("programs", [{ created_at: "2026-12-10T09:00:00.000Z" }]);
    const sitemap = await loadSitemap();

    await expect(sitemap()).resolves.toEqual([
      {
        url: "https://workshop.example/",
        lastModified: new Date("2026-12-10T09:00:00.000Z"),
        changeFrequency: "weekly",
        priority: 1,
      },
    ]);
    expect(supabase.callsFor("programs", "select")).toEqual([
      { table: "programs", method: "select", args: ["created_at"] },
    ]);
    expect(supabase.callsFor("programs", "order")).toEqual([
      {
        table: "programs",
        method: "order",
        args: ["created_at", { ascending: false }],
      },
    ]);
    expect(supabase.callsFor("programs", "limit")).toEqual([
      { table: "programs", method: "limit", args: [1] },
    ]);
  });

  it("falls back to a static sitemap when the database returns an error", async () => {
    supabase.failTable("programs", "permission denied");
    const sitemap = await loadSitemap();

    await expect(sitemap()).resolves.toEqual([
      { url: "https://workshop.example/", changeFrequency: "weekly", priority: 1 },
    ]);
  });

  it("falls back to a static sitemap when the client cannot be initialized", async () => {
    createClient.mockRejectedValueOnce(new Error("Missing env"));
    const sitemap = await loadSitemap();

    await expect(sitemap()).resolves.toEqual([
      { url: "https://workshop.example/", changeFrequency: "weekly", priority: 1 },
    ]);
  });

  it("falls back to a static sitemap when there are no programs", async () => {
    supabase.setTable("programs", []);
    const sitemap = await loadSitemap();

    await expect(sitemap()).resolves.toEqual([
      { url: "https://workshop.example/", changeFrequency: "weekly", priority: 1 },
    ]);
  });
});
