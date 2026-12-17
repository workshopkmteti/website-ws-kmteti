import { beforeEach, describe, expect, it, vi } from "vitest";
import { getUserProfileData } from "@/lib/queries/lms";
import { createSupabaseQueryMock } from "../helpers/supabaseQueryMock";

const mockGetUser = vi.fn();
const supabase = createSupabaseQueryMock();

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: supabase.from,
  })),
  createSupabaseAdminClient: vi.fn(),
}));

describe("getUserProfileData", () => {
  beforeEach(() => {
    supabase.reset();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "alya@ugm.ac.id" } },
      error: null,
    });
  });

  it("returns stored personal and academic fields", async () => {
    supabase.setTable("profiles", [
      {
        full_name: "Alya Putri",
        email: "alya@ugm.ac.id",
        phone: "08123456789",
        nim: "22/499999/TK/54000",
        university: "Universitas Gadjah Mada",
        major: "Teknik Elektro",
        batch: "2022",
        role: "participant",
      },
    ]);

    const profile = await getUserProfileData();

    expect(profile).toMatchObject({
      fullName: "Alya Putri",
      phone: "08123456789",
      nim: "22/499999/TK/54000",
      university: "Universitas Gadjah Mada",
      major: "Teknik Elektro",
      batch: "2022",
    });
  });

  it("badges an approved participant as active", async () => {
    supabase.setTable("profiles", [{ full_name: "Alya", email: "a@ugm.ac.id", role: "participant" }]);
    supabase.setTable("registrations", [{ id: "r1" }]);

    const profile = await getUserProfileData();

    expect(profile.badges).toEqual([{ label: "Active Participant", color: "emerald" }]);
  });

  it("badges administrators", async () => {
    supabase.setTable("profiles", [{ full_name: "Admin", email: "a@ugm.ac.id", role: "admin" }]);

    const profile = await getUserProfileData();

    expect(profile.badges).toEqual([{ label: "Admin", color: "purple" }]);
  });

  it("returns blanks without leaking placeholder identity when signed out", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    const profile = await getUserProfileData();

    expect(profile.fullName).toBe("");
    expect(profile.badges).toEqual([]);
  });
});
