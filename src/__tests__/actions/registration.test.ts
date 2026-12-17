import { beforeEach, describe, expect, it, vi } from "vitest";
import { submitRegistrationAction } from "@/actions/registration";
import { createSupabaseQueryMock } from "../helpers/supabaseQueryMock";

const mockGetUser = vi.fn();
const mockUpload = vi.fn();
const mockRemove = vi.fn();
const supabase = createSupabaseQueryMock();

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: supabase.from,
    storage: {
      from: () => ({
        upload: mockUpload,
        remove: mockRemove,
      }),
    },
  })),
  createSupabaseAdminClient: vi.fn(() => ({
    rpc: vi.fn(async () => ({ data: true, error: null })),
    storage: {
      from: () => ({
        remove: mockRemove,
      }),
    },
  })),
}));

const OPEN_PROGRAMS = [
  { tag: "Bootcamp", title: "Artificial Intelligence" },
  { tag: "Bootcamp", title: "Data Science" },
  { tag: "Pelatihan Genap", title: "STM32" },
  { tag: "Pelatihan Genap", title: "Web Development" },
  { tag: "Pelatihan Ganjil", title: "UI/UX Design" },
  { tag: "Pelatihan Ganjil", title: "Cybersecurity" },
];

function makeProofFile() {
  return new File(
    [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00])],
    "proof.png",
    { type: "image/png" },
  );
}

function makeForm(courses: string, file: File | null = makeProofFile()) {
  const formData = new FormData();
  formData.append("courses", courses);
  if (file) formData.append("proof", file);
  return formData;
}

describe("submitRegistrationAction validation & rollback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    supabase.reset();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "alya@ugm.ac.id" } },
      error: null,
    });
    mockUpload.mockResolvedValue({ data: { path: "user-1/proof.png" }, error: null });
    mockRemove.mockResolvedValue({ data: [], error: null });
    supabase.setTable("programs", OPEN_PROGRAMS);
  });

  it("rejects empty or whitespace-only course list", async () => {
    const empty = await submitRegistrationAction(makeForm("   ,  , "));
    expect(empty.ok).toBe(false);
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it("rejects submissions with more than 5 programs", async () => {
    const sixCourses = [
      "Bootcamp - Artificial Intelligence",
      "Bootcamp - Data Science",
      "Pelatihan Genap - STM32",
      "Pelatihan Genap - Web Development",
      "Pelatihan Ganjil - UI/UX Design",
      "Pelatihan Ganjil - Cybersecurity",
    ].join(",");

    const res = await submitRegistrationAction(makeForm(sixCourses));
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/5/);
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it("rejects arbitrary or closed programs not present in open programs table", async () => {
    const res = await submitRegistrationAction(makeForm("Program Palsu - Tidak Ada"));

    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/tidak tersedia|ditutup/i);
    expect(mockUpload).not.toHaveBeenCalled();
    expect(supabase.callsFor("programs", "eq")).toContainEqual({
      table: "programs",
      method: "eq",
      args: ["is_open", true],
    });
  });

  it("uploads one proof file and inserts all valid open programs referencing the same proof_path", async () => {
    const res = await submitRegistrationAction(
      makeForm("Bootcamp - Artificial Intelligence, Pelatihan Genap - STM32"),
    );

    expect(res.ok).toBe(true);
    expect(mockUpload).toHaveBeenCalledTimes(1);
    const uploadedPath = mockUpload.mock.calls[0][0] as string;
    const insertCalls = supabase.callsFor("registrations", "insert");
    expect(insertCalls).toHaveLength(1);
    expect(insertCalls[0].args[0]).toEqual([
      {
        user_id: "user-1",
        program_title: "Bootcamp - Artificial Intelligence",
        proof_path: uploadedPath,
        payment_status: "pending",
      },
      {
        user_id: "user-1",
        program_title: "Pelatihan Genap - STM32",
        proof_path: uploadedPath,
        payment_status: "pending",
      },
    ]);
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it("returns friendly message on active duplicate (23505) and rolls back uploaded proof", async () => {
    const originalFrom = supabase.from;
    const duplicateFrom = vi.fn((table: string) => {
      if (table === "registrations") {
        return {
          insert: vi.fn(async () => ({
            error: {
              code: "23505",
              message: 'duplicate key value violates unique constraint "registrations_active_user_program_key"',
            },
          })),
        };
      }
      return originalFrom(table);
    });

    const serverMod = await import("@/lib/supabase/server");
    vi.mocked(serverMod.createSupabaseServerClient).mockResolvedValueOnce({
      auth: { getUser: mockGetUser },
      from: duplicateFrom,
      storage: { from: () => ({ upload: mockUpload, remove: mockRemove }) },
    } as never);

    const res = await submitRegistrationAction(makeForm("Pelatihan Genap - STM32"));

    expect(res).toEqual({ ok: false, error: "Anda sudah mendaftar untuk program ini" });
    expect(mockUpload).toHaveBeenCalledTimes(1);
    const uploadedPath = mockUpload.mock.calls[0][0] as string;
    expect(mockRemove).toHaveBeenCalledWith([uploadedPath]);
  });

  it("rolls back uploaded proof when registration insert fails with a database error", async () => {
    supabase.failTable("registrations", "connection timeout");

    const res = await submitRegistrationAction(makeForm("Pelatihan Genap - STM32"));

    expect(res).toEqual({ ok: false, error: "connection timeout" });
    expect(mockUpload).toHaveBeenCalledTimes(1);
    const uploadedPath = mockUpload.mock.calls[0][0] as string;
    expect(mockRemove).toHaveBeenCalledWith([uploadedPath]);
  });

  it("rejects files whose magic bytes do not match declared MIME type", async () => {
    const spoofedPng = new File(["<html>not a png</html>"], "fake.png", { type: "image/png" });
    const res1 = await submitRegistrationAction(makeForm("Pelatihan Genap - STM32", spoofedPng));
    expect(res1.ok).toBe(false);
    expect(mockUpload).not.toHaveBeenCalled();

    const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const mismatchedMime = new File([jpegBytes], "actually-jpeg.png", { type: "image/png" });
    const res2 = await submitRegistrationAction(
      makeForm("Pelatihan Genap - STM32", mismatchedMime),
    );
    expect(res2.ok).toBe(false);
    expect(mockUpload).not.toHaveBeenCalled();
  });
});
