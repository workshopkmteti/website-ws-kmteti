import { describe, it, expect, vi, beforeEach } from "vitest";
import { saveProfileAction } from "@/actions/profile";

const mockGetUser = vi.fn();
const mockFrom = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: mockFrom,
  })),
}));

describe("Production Readiness Endpoints & Actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "alya@ugm.ac.id" } },
      error: null,
    });
  });

  it("saves profile updates via saveProfileAction", async () => {
    mockFrom.mockReturnValueOnce({
      update: () => ({
        eq: async () => ({ error: null }),
      }),
    });

    const formData = new FormData();
    formData.append("fullName", "Alya Putri");
    formData.append("phone", "08123456789");
    formData.append("nim", "22/499999/TK/54000");

    const res = await saveProfileAction(formData);
    expect(res.ok).toBe(true);
  });
});
