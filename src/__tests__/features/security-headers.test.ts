import { afterEach, describe, expect, it, vi } from "vitest";
import nextConfig from "../../../next.config";

describe("next.config.ts security headers", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns all required production security headers for /:path* without unsafe-eval while preserving /api X-Robots-Tag", async () => {
    vi.stubEnv("NODE_ENV", "production");

    expect(typeof nextConfig.headers).toBe("function");
    const rules = await nextConfig.headers!();

    expect(rules).toContainEqual({
      source: "/api/:path*",
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    });

    const securityRule = rules.find((rule) => rule.source === "/:path*");
    expect(securityRule).toBeDefined();

    const headerMap = new Map(securityRule!.headers.map((entry) => [entry.key, entry.value]));

    expect(headerMap.get("Strict-Transport-Security")).toBe(
      "max-age=63072000; includeSubDomains; preload",
    );
    expect(headerMap.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headerMap.get("X-Frame-Options")).toBe("DENY");
    expect(headerMap.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headerMap.get("Permissions-Policy")).toBe(
      "camera=(), microphone=(), geolocation=(), payment=()",
    );

    const csp = headerMap.get("Content-Security-Policy") ?? "";
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("img-src 'self' data: blob: https://*.supabase.co");
    expect(csp).toContain("connect-src 'self' https://*.supabase.co wss://*.supabase.co");
    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
    expect(csp).toContain("font-src 'self' data:");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("object-src 'none'");
  });

  it("adds unsafe-eval to script-src only in development", async () => {
    vi.stubEnv("NODE_ENV", "development");

    const rules = await nextConfig.headers!();
    const securityRule = rules.find((rule) => rule.source === "/:path*");
    const csp =
      securityRule?.headers.find((entry) => entry.key === "Content-Security-Policy")?.value ?? "";

    expect(csp).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval'");
  });
});
