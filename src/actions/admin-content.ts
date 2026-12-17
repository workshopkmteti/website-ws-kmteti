"use server";

import { revalidatePath } from "next/cache";
import { parseAnnouncement, parseProgram, parseSessionSchedule } from "@/features/admin-content/validation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { hasProgramLabel } from "@/lib/queries/admin-content";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/backend";

type ContentTable = "programs" | "session_schedules" | "announcements";
type MutationResult = {
  data: { id: string } | null;
  error: { code: string } | null;
};

const CONTENT_PATHS: Record<ContentTable, string[]> = {
  programs: ["/", "/admin", "/dashboard", "/jadwal", "/attendance", "/materials"],
  session_schedules: ["/dashboard", "/jadwal", "/attendance"],
  announcements: ["/dashboard", "/pengumuman"],
};

function isContentId(id: string): boolean {
  return typeof id === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
}

function finishMutation(table: ContentTable, result: MutationResult): ActionResult {
  if (result.error?.code === "23505" && table === "programs") {
    return { ok: false, error: "Nama program sudah digunakan." };
  }
  if (result.error?.code === "23505" && table === "session_schedules") {
    return { ok: false, error: "Nomor sesi sudah digunakan untuk program ini." };
  }
  if (result.error?.code === "23503" && table === "programs") {
    return { ok: false, error: "Program masih terhubung ke jadwal, materi, tugas, atau pendaftaran." };
  }
  if (result.error) return { ok: false, error: "Gagal menyimpan perubahan konten." };
  if (!result.data) return { ok: false, error: "Konten tidak ditemukan." };

  revalidatePath("/admin/content");
  for (const path of CONTENT_PATHS[table]) revalidatePath(path);
  return { ok: true };
}

async function saveProgram(formData: FormData, update?: { id: string }): Promise<ActionResult> {
  const gate = await requireAdmin();
  if ("error" in gate) return { ok: false, error: gate.error };
  if (update && !isContentId(update.id)) return { ok: false, error: "ID program tidak valid." };

  const program = parseProgram(formData);
  if ("error" in program) return { ok: false, error: program.error };

  const table = createSupabaseAdminClient().from("programs");
  const mutation = update ? table.update(program.data).eq("id", update.id) : table.insert(program.data);
  return finishMutation("programs", await mutation.select("id").maybeSingle());
}

async function saveSessionSchedule(formData: FormData, update?: { id: string }): Promise<ActionResult> {
  const gate = await requireAdmin();
  if ("error" in gate) return { ok: false, error: gate.error };
  if (update && !isContentId(update.id)) return { ok: false, error: "ID jadwal tidak valid." };

  const session = parseSessionSchedule(formData);
  if ("error" in session) return { ok: false, error: session.error };

  const admin = createSupabaseAdminClient();
  if (!(await hasProgramLabel(admin, session.data.program_title))) {
    return { ok: false, error: "Pilih program yang tersedia." };
  }

  const table = admin.from("session_schedules");
  const mutation = update ? table.update(session.data).eq("id", update.id) : table.insert(session.data);
  return finishMutation("session_schedules", await mutation.select("id").maybeSingle());
}

async function deleteContent(table: ContentTable, id: string): Promise<ActionResult> {
  const gate = await requireAdmin();
  if ("error" in gate) return { ok: false, error: gate.error };
  if (!isContentId(id)) return { ok: false, error: "ID konten tidak valid." };

  const result = await createSupabaseAdminClient().from(table).delete().eq("id", id).select("id").maybeSingle();
  return finishMutation(table, result);
}

export async function createProgramAction(formData: FormData): Promise<ActionResult> {
  return saveProgram(formData);
}

export async function updateProgramAction(id: string, formData: FormData): Promise<ActionResult> {
  return saveProgram(formData, { id });
}

export async function deleteProgramAction(id: string): Promise<ActionResult> {
  return deleteContent("programs", id);
}

export async function createSessionScheduleAction(formData: FormData): Promise<ActionResult> {
  return saveSessionSchedule(formData);
}

export async function updateSessionScheduleAction(id: string, formData: FormData): Promise<ActionResult> {
  return saveSessionSchedule(formData, { id });
}

export async function deleteSessionScheduleAction(id: string): Promise<ActionResult> {
  return deleteContent("session_schedules", id);
}

export async function createAnnouncementAction(formData: FormData): Promise<ActionResult> {
  const gate = await requireAdmin();
  if ("error" in gate) return { ok: false, error: gate.error };

  const announcement = parseAnnouncement(formData);
  if ("error" in announcement) return { ok: false, error: announcement.error };

  const result = await createSupabaseAdminClient().from("announcements")
    .insert(announcement.data).select("id").maybeSingle();
  return finishMutation("announcements", result);
}

export async function deleteAnnouncementAction(id: string): Promise<ActionResult> {
  return deleteContent("announcements", id);
}
