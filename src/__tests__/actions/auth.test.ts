import { beforeEach, describe, expect, it, vi } from "vitest";
import { registerAction, requestPasswordResetAction } from "@/actions/auth";
import { GET as authCallback } from "@/app/auth/callback/route";
import { config as proxyConfig } from "@/proxy";

const mockSignUp = vi.fn();
const mockResetPasswordForEmail = vi.fn();
const mockExchangeCodeForSession = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      signUp: mockSignUp,
      resetPasswordForEmail: mockResetPasswordForEmail,
      exchangeCodeForSession: mockExchangeCodeForSession,
    },
  })),
}));

function makeRegisterForm(overrides: Record<string, string> = {}) {
  const fields = {
    username: "Alya Putri",
    email: "alya@ugm.ac.id",
    password: "password123",
    confirmPassword: "password123",
    ...overrides,
  };
  const formData = new FormData();
  Object.entries(fields).forEach(([key, value]) => formData.append(key, value));
  return formData;
}

describe("registerAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSignUp.mockResolvedValue({ error: null });
  });

  it("rejects passwords shorter than MIN_PASSWORD_LENGTH", async () => {
    const result = await registerAction(
      makeRegisterForm({ password: "short", confirmPassword: "short" }),
    );

    expect(result).toEqual({ ok: false, error: "Password minimal 8 karakter." });
    expect(mockSignUp).not.toHaveBeenCalled();
  });

  it("rejects mismatched password confirmation", async () => {
    const result = await registerAction(
      makeRegisterForm({ password: "password123", confirmPassword: "different123" }),
    );

    expect(result.ok).toBe(false);
    expect(mockSignUp).not.toHaveBeenCalled();
  });

  it("registers user when password meets minimum length and matches confirmation", async () => {
    const result = await registerAction(makeRegisterForm());

    expect(result).toEqual({ ok: true });
    expect(mockSignUp).toHaveBeenCalledWith({
      email: "alya@ugm.ac.id",
      password: "password123",
      options: { data: { full_name: "Alya Putri" } },
    });
  });
});

describe("requestPasswordResetAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockResetPasswordForEmail.mockResolvedValue({ error: null });
  });

  it("rejects empty or invalid email", async () => {
    const empty = await requestPasswordResetAction("   ", "https://workshop.ugm.ac.id");
    expect(empty.ok).toBe(false);

    const invalid = await requestPasswordResetAction("not-an-email", "https://workshop.ugm.ac.id");
    expect(invalid.ok).toBe(false);

    expect(mockResetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("calls resetPasswordForEmail with callback redirect to /auth/reset-password", async () => {
    const result = await requestPasswordResetAction(
      "  alya@ugm.ac.id  ",
      "https://workshop.ugm.ac.id/",
    );

    expect(result).toEqual({ ok: true });
    expect(mockResetPasswordForEmail).toHaveBeenCalledWith("alya@ugm.ac.id", {
      redirectTo: "https://workshop.ugm.ac.id/auth/callback?next=/auth/reset-password",
    });
  });

  it("surfaces Supabase errors", async () => {
    mockResetPasswordForEmail.mockResolvedValue({
      error: { message: "Rate limit exceeded" },
    });

    const result = await requestPasswordResetAction("alya@ugm.ac.id", "https://workshop.ugm.ac.id");
    expect(result).toEqual({ ok: false, error: "Rate limit exceeded" });
  });
});

describe("password recovery routing guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockExchangeCodeForSession.mockResolvedValue({ error: null });
  });

  it("redirects recovery callback to /auth/reset-password after exchanging code", async () => {
    const res = await authCallback(
      new Request(
        "https://workshop.ugm.ac.id/auth/callback?code=recovery-code&next=/auth/reset-password",
      ),
    );

    expect(mockExchangeCodeForSession).toHaveBeenCalledWith("recovery-code");
    expect(res.headers.get("location")).toBe("https://workshop.ugm.ac.id/auth/reset-password");
  });

  it("does not protect /auth/reset-password or /auth/forgot-password in proxy matcher", () => {
    const matchers = proxyConfig.matcher;
    const matchesPath = (path: string) =>
      matchers.some((pattern) => {
        const prefix = pattern.replace(/\/:path\*$/, "");
        return path === prefix || path.startsWith(`${prefix}/`);
      });

    expect(matchesPath("/auth/reset-password")).toBe(false);
    expect(matchesPath("/auth/forgot-password")).toBe(false);
    expect(matchesPath("/dashboard")).toBe(true);
  });
});
