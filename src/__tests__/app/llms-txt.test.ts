/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseQueryMock } from "../helpers/supabaseQueryMock";

const supabase = createSupabaseQueryMock();
const createClient = vi.fn(async () => ({ from: supabase.from }));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: () => createClient(),
}));

const routeFiles = import.meta.glob<{
  GET: () => Promise<Response>;
  revalidate?: number;
}>("../../app/llms.txt/route.ts");

async function loadRoute() {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://workshop.example/");
  const load = routeFiles["../../app/llms.txt/route.ts"];
  expect(load).toBeDefined();
  return load();
}

beforeEach(() => {
  vi.clearAllMocks();
  supabase.reset();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("llms.txt route", () => {
  it("returns markdown with program information and required sections", async () => {
    supabase.setTable("programs", [
      {
        id: "p1",
        slug: "image-processing",
        tag: "Pelatihan Genap",
        title: "IMAGE PROCESSING",
        description: "Belajar pengolahan citra.",
        schedule: "6 sesi, mulai 1 Mei 2026",
        prerequisites: "Dasar Python",
        is_open: true,
      },
      {
        id: "p2",
        slug: "iot",
        tag: "Pelatihan Ganjil",
        title: "IOT",
        description: "Dasar Internet of Things.",
        schedule: "6 sesi",
        prerequisites: "Dasar elektronika",
        is_open: false,
      },
    ]);

    const { GET, revalidate } = await loadRoute();
    const response = await GET();
    const body = await response.text();

    expect(revalidate).toBe(3600);
    expect(response.headers.get("content-type")).toContain("text/plain");
    expect(body).toContain("# Workshop KMTETI");
    expect(body).toContain("> ");
    expect(body).toContain("## Program");
    expect(body).toContain("Pelatihan Genap - IMAGE PROCESSING");
    expect(body).toContain("Belajar pengolahan citra.");
    expect(body).toContain("6 sesi, mulai 1 Mei 2026");
    expect(body).toContain("Dasar Python");
    expect(body).toMatch(/Buka/i);
    expect(body).toContain("Pelatihan Ganjil - IOT");
    expect(body).toMatch(/Tutup/i);
    expect(body).toContain("## Cara mendaftar");
    expect(body).toContain("## Syarat sertifikat");
    expect(body).toContain("final project");
    expect(body).toMatch(/maksimal 2 dari 6 sesi/i);
    expect(body).toContain("## Commitment fee");
    expect(body).toMatch(/1 MB/i);
    expect(body).toMatch(/dikembalikan/i);
    expect(body).toContain("## Kontak");
    expect(body).toContain("@workshop.kmteti");
    expect(body).toContain("workshop.kmteti@ugm.ac.id");
    expect(body).not.toMatch(/whatsapp_group_url/i);
    expect(body).not.toMatch(/whatsapp group url/i);
  });

  it("returns static content without error when the database fails", async () => {
    supabase.failTable("programs", "permission denied");

    const { GET } = await loadRoute();
    const response = await GET();
    const body = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/plain");
    expect(body).toContain("# Workshop KMTETI");
    expect(body).toContain("## Cara mendaftar");
    expect(body).toContain("## Syarat sertifikat");
    expect(body).toContain("## Commitment fee");
    expect(body).toContain("## Kontak");
    expect(body).toContain("workshop.kmteti@ugm.ac.id");
  });

  it("returns static content without error when the client cannot be initialized", async () => {
    createClient.mockRejectedValueOnce(new Error("Missing env"));

    const { GET } = await loadRoute();
    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.text()).resolves.toContain("# Workshop KMTETI");
  });
});
