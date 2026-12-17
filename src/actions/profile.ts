"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { RATE_LIMIT_ERROR_MESSAGE, checkRateLimit } from "@/lib/rateLimit";
import { MIN_PASSWORD_LENGTH, isValidIndonesianPhone } from "@/utils/validation";
import type { ActionResult } from "@/types/backend";

function readField(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function saveProfileAction(formData: FormData): Promise<ActionResult> {
  const fullName = readField(formData, "fullName");
  const phone = readField(formData, "phone");

  if (!fullName) {
    return { ok: false, error: "Nama lengkap wajib diisi." };
  }

  if (phone && !isValidIndonesianPhone(phone)) {
    return { ok: false, error: "Nomor telepon tidak valid (gunakan format Indonesia)." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: "Unauthorized" };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: fullName,
      phone: phone || null,
      nim: readField(formData, "nim") || null,
      university: readField(formData, "university"),
      major: readField(formData, "major"),
      batch: readField(formData, "batch"),
    })
    .eq("id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function changePasswordAction(
  newPassword: string,
  confirmPassword: string,
): Promise<ActionResult> {
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `Password minimal ${MIN_PASSWORD_LENGTH} karakter.` };
  }

  if (newPassword !== confirmPassword) {
    return { ok: false, error: "Konfirmasi password tidak cocok." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: "Unauthorized" };
  }

  const allowed = await checkRateLimit({
    action: "change_password",
    max: 5,
    windowSeconds: 3600,
    userId: user.id,
  });
  if (!allowed) {
    return { ok: false, error: RATE_LIMIT_ERROR_MESSAGE };
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}
