"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { RATE_LIMIT_ERROR_MESSAGE, checkRateLimit } from "@/lib/rateLimit";
import type { ActionResult } from "@/types/backend";
import { MIN_PASSWORD_LENGTH } from "@/utils/validation";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function loginAction(formData: FormData): Promise<ActionResult> {
  const email = String(formData.get("email") ?? formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { ok: false, error: "Email dan password wajib diisi." };
  }

  const allowed = await checkRateLimit({
    action: "login",
    max: 10,
    windowSeconds: 60,
    email,
  });
  if (!allowed) {
    return { ok: false, error: RATE_LIMIT_ERROR_MESSAGE };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function registerAction(formData: FormData): Promise<ActionResult> {
  const fullName = String(formData.get("username") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!email || !password) {
    return { ok: false, error: "Email dan password wajib diisi." };
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `Password minimal ${MIN_PASSWORD_LENGTH} karakter.` };
  }

  if (password !== confirmPassword) {
    return { ok: false, error: "Data pendaftaran tidak valid atau password tidak cocok." };
  }

  const allowed = await checkRateLimit({
    action: "register",
    max: 5,
    windowSeconds: 3600,
  });
  if (!allowed) {
    return { ok: false, error: RATE_LIMIT_ERROR_MESSAGE };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function requestPasswordResetAction(
  email: string,
  origin: string,
): Promise<ActionResult> {
  const trimmedEmail = email.trim();
  if (!EMAIL_PATTERN.test(trimmedEmail)) {
    return { ok: false, error: "Masukkan alamat email yang valid." };
  }

  const baseOrigin = origin.trim().replace(/\/+$/, "");
  if (!baseOrigin) {
    return { ok: false, error: "Origin aplikasi tidak valid." };
  }

  const [emailAllowed, ipAllowed] = await Promise.all([
    checkRateLimit({
      action: "password_reset_email",
      max: 3,
      windowSeconds: 3600,
      email: trimmedEmail,
      includeIp: false,
    }),
    checkRateLimit({
      action: "password_reset_ip",
      max: 10,
      windowSeconds: 3600,
      includeIp: true,
    }),
  ]);
  if (!emailAllowed || !ipAllowed) {
    return { ok: false, error: RATE_LIMIT_ERROR_MESSAGE };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
    redirectTo: `${baseOrigin}/auth/callback?next=/auth/reset-password`,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function verifyOtpAction(email: string, token: string): Promise<ActionResult> {
  if (!email || !token) {
    return { ok: false, error: "Email dan kode OTP wajib diisi." };
  }

  const allowed = await checkRateLimit({
    action: "verify_otp",
    max: 10,
    windowSeconds: 600,
    email,
  });
  if (!allowed) {
    return { ok: false, error: RATE_LIMIT_ERROR_MESSAGE };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: "signup",
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function resendOtpAction(email: string): Promise<ActionResult> {
  if (!email) {
    return { ok: false, error: "Email tidak ditemukan." };
  }

  const allowed = await checkRateLimit({
    action: "resend_otp",
    max: 5,
    windowSeconds: 3600,
    email,
  });
  if (!allowed) {
    return { ok: false, error: RATE_LIMIT_ERROR_MESSAGE };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function signInWithGoogleAction(
  origin: string,
): Promise<ActionResult<{ url: string }>> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback` },
  });

  if (error || !data.url) {
    return { ok: false, error: error?.message ?? "Gagal memulai login Google." };
  }

  return { ok: true, data: { url: data.url } };
}

export async function logoutAction(): Promise<ActionResult> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
