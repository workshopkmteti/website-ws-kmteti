import { headers } from "next/headers";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const RATE_LIMIT_ERROR_MESSAGE =
  "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.";

export type RateLimitOptions = {
  action: string;
  max: number;
  windowSeconds: number;
  email?: string;
  userId?: string;
  includeIp?: boolean;
};

export async function getClientIp(): Promise<string> {
  try {
    const headerStore = await headers();
    const forwardedFor = headerStore.get("x-forwarded-for");
    if (forwardedFor) {
      const firstIp = forwardedFor.split(",")[0]?.trim();
      if (firstIp) return firstIp;
    }
    const realIp = headerStore.get("x-real-ip")?.trim();
    if (realIp) return realIp;
  } catch {
    // Outside a Next.js request context (e.g. unit tests).
  }
  return "unknown";
}

export function buildRateLimitKey(parts: {
  action: string;
  ip?: string;
  email?: string;
  userId?: string;
}): string {
  const segments = [parts.action];
  if (parts.ip) segments.push(parts.ip.trim().toLowerCase());
  if (parts.userId) segments.push(parts.userId.trim());
  if (parts.email) segments.push(parts.email.trim().toLowerCase());
  return segments.join(":");
}

export async function checkRateLimit(options: RateLimitOptions): Promise<boolean> {
  const includeIp = options.includeIp ?? !options.userId;
  const ip = includeIp ? await getClientIp() : undefined;
  const key = buildRateLimitKey({
    action: options.action,
    ip,
    email: options.email,
    userId: options.userId,
  });

  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.rpc("check_rate_limit", {
      p_key: key,
      p_max: options.max,
      p_window_seconds: options.windowSeconds,
    });

    if (error) {
      console.error("[rateLimit] check_rate_limit RPC failed:", error.message);
      return true;
    }

    return data !== false;
  } catch (error) {
    console.error("[rateLimit] unexpected error checking rate limit:", error);
    return true;
  }
}
