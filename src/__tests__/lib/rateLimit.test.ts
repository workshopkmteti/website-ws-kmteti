import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildRateLimitKey, checkRateLimit, getClientIp } from "@/lib/rateLimit";

const mockHeaders = vi.fn();
const mockRpc = vi.fn();

vi.mock("next/headers", () => ({
  headers: () => mockHeaders(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseAdminClient: vi.fn(() => ({
    rpc: mockRpc,
  })),
}));

describe("rateLimit helper", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHeaders.mockResolvedValue(
      new Headers({ "x-forwarded-for": "203.0.113.42, 10.0.0.1" }),
    );
    mockRpc.mockResolvedValue({ data: true, error: null });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("extracts the first IP from x-forwarded-for", async () => {
    expect(await getClientIp()).toBe("203.0.113.42");
  });

  it("falls back to unknown when headers are unavailable", async () => {
    mockHeaders.mockRejectedValueOnce(new Error("no request context"));
    expect(await getClientIp()).toBe("unknown");
  });

  it("builds normalized rate limit keys from action, IP, userId, and email", () => {
    expect(
      buildRateLimitKey({ action: "login", ip: "203.0.113.42", email: "Alya@UGM.ac.id" }),
    ).toBe("login:203.0.113.42:alya@ugm.ac.id");
    expect(buildRateLimitKey({ action: "registration", userId: "user-1" })).toBe(
      "registration:user-1",
    );
  });

  it("calls check_rate_limit RPC with computed key and returns false when limit is exceeded", async () => {
    mockRpc.mockResolvedValueOnce({ data: false, error: null });

    const allowed = await checkRateLimit({
      action: "login",
      max: 10,
      windowSeconds: 60,
      email: "Alya@ugm.ac.id",
    });

    expect(allowed).toBe(false);
    expect(mockRpc).toHaveBeenCalledWith("check_rate_limit", {
      p_key: "login:203.0.113.42:alya@ugm.ac.id",
      p_max: 10,
      p_window_seconds: 60,
    });
  });

  it("fails open and logs error when the RPC returns a database error", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockRpc.mockResolvedValueOnce({ data: null, error: { message: "db unreachable" } });

    const allowed = await checkRateLimit({
      action: "register",
      max: 5,
      windowSeconds: 3600,
    });

    expect(allowed).toBe(true);
    expect(errorSpy).toHaveBeenCalled();
  });

  it("fails open and logs error when the admin client throws unexpectedly", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockRpc.mockRejectedValueOnce(new Error("network failure"));

    const allowed = await checkRateLimit({
      action: "register",
      max: 5,
      windowSeconds: 3600,
    });

    expect(allowed).toBe(true);
    expect(errorSpy).toHaveBeenCalled();
  });
});
