"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCompetitionStatus, validCompetitionHref } from "@/features/competition/summary";
import { getCompetitionRegistrationTarget } from "@/lib/queries/competitions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/backend";

export async function registerCompetitionAction(formData: FormData): Promise<ActionResult> {
  const slug = formData.get("slug");
  if (typeof slug !== "string" || slug.length > 200 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    return { ok: false, error: "Kompetisi tidak valid." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return { ok: false, error: "Silakan masuk untuk mendaftar kompetisi." };
  }

  const { data: competition, error: fetchError } = await getCompetitionRegistrationTarget(supabase, slug);
  if (fetchError) return { ok: false, error: "Gagal memuat kompetisi. Silakan coba lagi." };
  if (!competition) return { ok: false, error: "Kompetisi tidak ditemukan." };

  const registerHref = validCompetitionHref(competition.register_href);
  const status = getCompetitionStatus({ dueAt: competition.due_at, registerHref, registered: false });
  if (status === "Closed") return { ok: false, error: "Pendaftaran kompetisi sudah ditutup." };
  if (!registerHref) return { ok: false, error: "Pendaftaran kompetisi belum dibuka." };

  const { error } = await supabase.from("competition_registrations").upsert(
    { competition_id: competition.id, user_id: user.id },
    { onConflict: "competition_id,user_id", ignoreDuplicates: true },
  );
  if (error) return { ok: false, error: "Gagal mendaftar kompetisi. Silakan coba lagi." };

  revalidatePath("/competition");
  revalidatePath(`/competition/${slug}`);
  redirect(registerHref);
}
