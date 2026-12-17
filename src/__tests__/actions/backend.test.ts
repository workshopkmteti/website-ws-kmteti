import { describe, it, expect, vi, beforeEach } from "vitest";
import { submitRegistrationAction } from "@/actions/registration";
import { submitFinalProjectAction } from "@/actions/lms";

const mockGetUser = vi.fn();
const mockFrom = vi.fn();
const mockStorageFrom = vi.fn();
const mockSendRegEmail = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: mockFrom,
    storage: { from: mockStorageFrom },
  })),
  createSupabaseAdminClient: vi.fn(() => ({
    from: mockFrom,
    storage: { from: mockStorageFrom },
  })),
}));

vi.mock("@/lib/sendgrid", () => ({
  sendRegistrationConfirmedEmail: (...args: unknown[]) => mockSendRegEmail(...args),
}));

function makeAdminQueryChain() {
  const chain = {
    select: vi.fn(() => chain),
    eq: vi.fn(() => chain),
    single: vi.fn(async () => ({
      data: {
        role: "admin",
        user_id: "peserta-1",
        program_title: "IMAGE PROCESSING",
        email: "peserta@ugm.ac.id",
        full_name: "Alya",
      },
      error: null,
    })),
    update: vi.fn(() => chain),
    insert: vi.fn(async () => ({ error: null })),
    upsert: vi.fn(async () => ({ error: null })),
    delete: vi.fn(() => chain),
    neq: vi.fn(async () => ({ error: null })),
    maybeSingle: vi.fn(async () => ({ data: null, error: null })),
  };
  return chain;
}

describe("Backend Server Actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "user@ugm.ac.id" } },
      error: null,
    });
    mockFrom.mockImplementation((table: string) => {
      if (table === "programs") {
        const programsChain = {
          select: vi.fn(() => programsChain),
          eq: vi.fn(async () => ({
            data: [{ tag: "Pelatihan Genap", title: "IMAGE PROCESSING" }],
            error: null,
          })),
        };
        return programsChain;
      }
      return makeAdminQueryChain();
    });
    mockStorageFrom.mockReturnValue({
      upload: vi.fn(async () => ({ data: { path: "proofs/user-1.png" }, error: null })),
      remove: vi.fn(async () => ({ data: [], error: null })),
    });
    mockSendRegEmail.mockResolvedValue({ ok: true });
  });

  it("rejects commitment fee proof larger than 1 MB server-side", async () => {
    const formData = new FormData();
    formData.append("courses", "Pelatihan Genap - IMAGE PROCESSING");
    const bigFile = new File(["x"], "proof.png", { type: "image/png" });
    Object.defineProperty(bigFile, "size", { value: 1024 * 1024 + 1 });
    formData.append("proof", bigFile);

    const res = await submitRegistrationAction(formData);
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/1 MB/i);
  });

  it("accepts valid commitment fee proof <= 1 MB", async () => {
    const formData = new FormData();
    formData.append("courses", "Pelatihan Genap - IMAGE PROCESSING");
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const validFile = new File([pngBytes], "proof.png", { type: "image/png" });
    formData.append("proof", validFile);

    const res = await submitRegistrationAction(formData);
    expect(res.ok).toBe(true);
  });

  it("validates final project URL in submitFinalProjectAction", async () => {
    const bad = await submitFinalProjectAction("reg-1", "https://evil.example.com/file");
    expect(bad.ok).toBe(false);

    const good = await submitFinalProjectAction("reg-1", "https://github.com/kmteti/ws");
    expect(good.ok).toBe(true);
  });
});
