import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseQueryMock } from "../helpers/supabaseQueryMock";
import { PUBLIC_PROGRAM_COLUMNS } from "@/features/programs/public";
import { getPublicPrograms } from "@/lib/queries/programs";

const supabase = createSupabaseQueryMock();
const mockGetUser = vi.fn();
const mockCreateClient = vi.fn(async () => ({
  auth: { getUser: mockGetUser },
  from: supabase.from,
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: () => mockCreateClient(),
}));

describe("getPublicPrograms", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    supabase.reset();
  });

  it("queries public program columns without requiring authentication", async () => {
    supabase.setTable("programs", [
      {
        id: "p1",
        slug: "image-processing",
        tag: "Pelatihan Genap",
        title: "IMAGE PROCESSING",
        description: "Belajar pengolahan citra dengan OpenCV.",
        schedule: "6 Sesi (Sabtu, 09:00 - 12:00 WIB)",
        prerequisites: "Dasar Python",
        is_open: true,
      },
      {
        id: "p2",
        slug: "matlab",
        tag: "Pelatihan Genap",
        title: "MatLab",
        description: "Analisis data dan Simulink.",
        schedule: "6 Sesi (Sabtu, 13:00 - 16:00 WIB)",
        prerequisites: "Matematika Teknik Dasar",
        is_open: false,
      },
    ]);

    const programs = await getPublicPrograms();

    expect(mockGetUser).not.toHaveBeenCalled();
    expect(supabase.callsFor("programs", "select")).toEqual([
      { table: "programs", method: "select", args: [PUBLIC_PROGRAM_COLUMNS] },
    ]);
    expect(supabase.callsFor("programs", "order")).toEqual([
      { table: "programs", method: "order", args: ["is_open", { ascending: false }] },
      { table: "programs", method: "order", args: ["created_at", { ascending: true }] },
    ]);
    expect(programs).toEqual([
      {
        id: "p1",
        slug: "image-processing",
        tag: "Pelatihan Genap",
        title: "IMAGE PROCESSING",
        label: "Pelatihan Genap - IMAGE PROCESSING",
        description: "Belajar pengolahan citra dengan OpenCV.",
        schedule: "6 Sesi (Sabtu, 09:00 - 12:00 WIB)",
        prerequisites: "Dasar Python",
        isOpen: true,
      },
      {
        id: "p2",
        slug: "matlab",
        tag: "Pelatihan Genap",
        title: "MatLab",
        label: "Pelatihan Genap - MatLab",
        description: "Analisis data dan Simulink.",
        schedule: "6 Sesi (Sabtu, 13:00 - 16:00 WIB)",
        prerequisites: "Matematika Teknik Dasar",
        isOpen: false,
      },
    ]);
  });

  it("returns an empty list when no programs exist", async () => {
    supabase.setTable("programs", []);
    await expect(getPublicPrograms()).resolves.toEqual([]);
  });

  it("returns an empty list when Supabase returns an error", async () => {
    supabase.failTable("programs", "permission denied");
    await expect(getPublicPrograms()).resolves.toEqual([]);
  });

  it("returns an empty list when Supabase client cannot be initialized", async () => {
    mockCreateClient.mockRejectedValueOnce(new Error("Missing env"));
    await expect(getPublicPrograms()).resolves.toEqual([]);
  });
});
