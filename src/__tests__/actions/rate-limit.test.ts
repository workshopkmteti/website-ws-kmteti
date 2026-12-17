import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  loginAction,
  registerAction,
  requestPasswordResetAction,
  resendOtpAction,
  verifyOtpAction,
} from "@/actions/auth";
import { changePasswordAction } from "@/actions/profile";
import { submitRegistrationAction } from "@/actions/registration";
import { RATE_LIMIT_ERROR_MESSAGE } from "@/lib/rateLimit";

const mockCheckRateLimit = vi.fn();
const mockSignInWithPassword = vi.fn();
const mockSignUp = vi.fn();
const mockResetPasswordForEmail = vi.fn();
const mockResend = vi.fn();
const mockVerifyOtp = vi.fn();
const mockGetUser = vi.fn();
const mockUpdateUser = vi.fn();
const mockFrom = vi.fn();
const mockStorageFrom = vi.fn();

vi.mock("@/lib/rateLimit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/rateLimit")>();
  return {
    ...actual,
    checkRateLimit: (...args: unknown[]) => mockCheckRateLimit(...args),
  };
});

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      signInWithPassword: mockSignInWithPassword,
      signUp: mockSignUp,
      resetPasswordForEmail: mockResetPasswordForEmail,
      resend: mockResend,
      verifyOtp: mockVerifyOtp,
      getUser: mockGetUser,
      updateUser: mockUpdateUser,
    },
    from: mockFrom,
    storage: { from: mockStorageFrom },
  })),
  createSupabaseAdminClient: vi.fn(() => ({
    storage: { from: mockStorageFrom },
  })),
}));

const VALID_PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);

describe("Action rate limiting enforcement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCheckRateLimit.mockResolvedValue(true);
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "alya@ugm.ac.id" } },
      error: null,
    });
  });

  it("rate limits loginAction at 10 per minute per IP+email", async () => {
    mockCheckRateLimit.mockResolvedValueOnce(false);
    const formData = new FormData();
    formData.append("email", "alya@ugm.ac.id");
    formData.append("password", "password123");

    const res = await loginAction(formData);

    expect(res).toEqual({ ok: false, error: RATE_LIMIT_ERROR_MESSAGE });
    expect(mockCheckRateLimit).toHaveBeenCalledWith({
      action: "login",
      max: 10,
      windowSeconds: 60,
      email: "alya@ugm.ac.id",
    });
    expect(mockSignInWithPassword).not.toHaveBeenCalled();
  });

  it("rate limits registerAction at 5 per hour per IP", async () => {
    mockCheckRateLimit.mockResolvedValueOnce(false);
    const formData = new FormData();
    formData.append("username", "Alya");
    formData.append("email", "alya@ugm.ac.id");
    formData.append("password", "password123");
    formData.append("confirmPassword", "password123");

    const res = await registerAction(formData);

    expect(res).toEqual({ ok: false, error: RATE_LIMIT_ERROR_MESSAGE });
    expect(mockCheckRateLimit).toHaveBeenCalledWith({
      action: "register",
      max: 5,
      windowSeconds: 3600,
    });
    expect(mockSignUp).not.toHaveBeenCalled();
  });

  it("rate limits requestPasswordResetAction at 3/hour per email and 10/hour per IP", async () => {
    mockCheckRateLimit.mockResolvedValueOnce(false).mockResolvedValueOnce(true);

    const emailBlocked = await requestPasswordResetAction(
      "alya@ugm.ac.id",
      "https://workshop.ugm.ac.id",
    );
    expect(emailBlocked).toEqual({ ok: false, error: RATE_LIMIT_ERROR_MESSAGE });
    expect(mockCheckRateLimit).toHaveBeenCalledWith({
      action: "password_reset_email",
      max: 3,
      windowSeconds: 3600,
      email: "alya@ugm.ac.id",
      includeIp: false,
    });
    expect(mockCheckRateLimit).toHaveBeenCalledWith({
      action: "password_reset_ip",
      max: 10,
      windowSeconds: 3600,
      includeIp: true,
    });
    expect(mockResetPasswordForEmail).not.toHaveBeenCalled();

    vi.clearAllMocks();
    mockCheckRateLimit.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    const ipBlocked = await requestPasswordResetAction(
      "alya@ugm.ac.id",
      "https://workshop.ugm.ac.id",
    );
    expect(ipBlocked).toEqual({ ok: false, error: RATE_LIMIT_ERROR_MESSAGE });
    expect(mockResetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("rate limits resendOtpAction at 5 per hour", async () => {
    mockCheckRateLimit.mockResolvedValueOnce(false);

    const res = await resendOtpAction("alya@ugm.ac.id");

    expect(res).toEqual({ ok: false, error: RATE_LIMIT_ERROR_MESSAGE });
    expect(mockCheckRateLimit).toHaveBeenCalledWith({
      action: "resend_otp",
      max: 5,
      windowSeconds: 3600,
      email: "alya@ugm.ac.id",
    });
    expect(mockResend).not.toHaveBeenCalled();
  });

  it("rate limits verifyOtpAction at 10 per 10 minutes", async () => {
    mockCheckRateLimit.mockResolvedValueOnce(false);

    const res = await verifyOtpAction("alya@ugm.ac.id", "123456");

    expect(res).toEqual({ ok: false, error: RATE_LIMIT_ERROR_MESSAGE });
    expect(mockCheckRateLimit).toHaveBeenCalledWith({
      action: "verify_otp",
      max: 10,
      windowSeconds: 600,
      email: "alya@ugm.ac.id",
    });
    expect(mockVerifyOtp).not.toHaveBeenCalled();
  });

  it("rate limits submitRegistrationAction at 10 per hour per user", async () => {
    mockCheckRateLimit.mockResolvedValueOnce(false);
    const formData = new FormData();
    formData.append("courses", "Bootcamp - AI");
    formData.append("proof", new File([VALID_PNG], "proof.png", { type: "image/png" }));

    const res = await submitRegistrationAction(formData);

    expect(res).toEqual({ ok: false, error: RATE_LIMIT_ERROR_MESSAGE });
    expect(mockCheckRateLimit).toHaveBeenCalledWith({
      action: "registration",
      max: 10,
      windowSeconds: 3600,
      userId: "user-1",
    });
    expect(mockFrom).not.toHaveBeenCalled();
    expect(mockStorageFrom).not.toHaveBeenCalled();
  });

  it("rate limits changePasswordAction at 5 per hour per user", async () => {
    mockCheckRateLimit.mockResolvedValueOnce(false);

    const res = await changePasswordAction("newpassword123", "newpassword123");

    expect(res).toEqual({ ok: false, error: RATE_LIMIT_ERROR_MESSAGE });
    expect(mockCheckRateLimit).toHaveBeenCalledWith({
      action: "change_password",
      max: 5,
      windowSeconds: 3600,
      userId: "user-1",
    });
    expect(mockUpdateUser).not.toHaveBeenCalled();
  });
});
