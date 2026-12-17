import { beforeEach, describe, expect, it, vi } from "vitest";
import { changePasswordAction, saveProfileAction } from "@/actions/profile";

const mockGetUser = vi.fn();
const mockUpdateUser = vi.fn();
const mockProfileUpdate = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser, updateUser: mockUpdateUser },
    from: () => ({ update: mockProfileUpdate }),
  })),
}));

function profileForm(overrides: Record<string, string> = {}) {
  const fields = {
    fullName: "Alya Putri",
    phone: "08123456789",
    nim: "22/499999/TK/54000",
    university: "Universitas Gadjah Mada",
    major: "Teknik Elektro",
    batch: "2022",
    ...overrides,
  };
  const formData = new FormData();
  Object.entries(fields).forEach(([key, value]) => formData.append(key, value));
  return formData;
}

describe("saveProfileAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    mockProfileUpdate.mockReturnValue({ eq: async () => ({ error: null }) });
  });

  it("stores personal and academic fields on the signed in profile", async () => {
    const result = await saveProfileAction(profileForm());

    expect(result.ok).toBe(true);
    expect(mockProfileUpdate).toHaveBeenCalledWith({
      full_name: "Alya Putri",
      phone: "08123456789",
      nim: "22/499999/TK/54000",
      university: "Universitas Gadjah Mada",
      major: "Teknik Elektro",
      batch: "2022",
    });
  });

  it("rejects an empty name", async () => {
    const result = await saveProfileAction(profileForm({ fullName: " " }));

    expect(result).toEqual({ ok: false, error: "Nama lengkap wajib diisi." });
    expect(mockProfileUpdate).not.toHaveBeenCalled();
  });

  it("rejects a malformed phone number", async () => {
    const result = await saveProfileAction(profileForm({ phone: "123" }));

    expect(result).toEqual({ ok: false, error: "Nomor telepon tidak valid (gunakan format Indonesia)." });
    expect(mockProfileUpdate).not.toHaveBeenCalled();
  });

  it("allows an empty phone number", async () => {
    const result = await saveProfileAction(profileForm({ phone: "" }));

    expect(result.ok).toBe(true);
    expect(mockProfileUpdate).toHaveBeenCalledWith(expect.objectContaining({ phone: null }));
  });

  it("requires a signed in user", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    expect(await saveProfileAction(profileForm())).toEqual({ ok: false, error: "Unauthorized" });
  });
});

describe("changePasswordAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    mockUpdateUser.mockResolvedValue({ error: null });
  });

  it("updates the password through Supabase Auth", async () => {
    const result = await changePasswordAction("kata-sandi-baru", "kata-sandi-baru");

    expect(result.ok).toBe(true);
    expect(mockUpdateUser).toHaveBeenCalledWith({ password: "kata-sandi-baru" });
  });

  it("rejects mismatching confirmation", async () => {
    const result = await changePasswordAction("kata-sandi-baru", "lainnya-lagi");

    expect(result).toEqual({ ok: false, error: "Konfirmasi password tidak cocok." });
    expect(mockUpdateUser).not.toHaveBeenCalled();
  });

  it("rejects passwords shorter than eight characters", async () => {
    const result = await changePasswordAction("pendek", "pendek");

    expect(result).toEqual({ ok: false, error: "Password minimal 8 karakter." });
    expect(mockUpdateUser).not.toHaveBeenCalled();
  });

  it("surfaces Supabase errors", async () => {
    mockUpdateUser.mockResolvedValue({ error: { message: "Password terlalu lemah" } });

    expect(await changePasswordAction("kata-sandi-baru", "kata-sandi-baru")).toEqual({
      ok: false,
      error: "Password terlalu lemah",
    });
  });
});
