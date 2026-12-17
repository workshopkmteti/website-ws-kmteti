"use server";

import { revalidatePath } from "next/cache";
import { assignmentAvailability } from "@/features/assignments/availability";
import { isValidFinalProjectUrl } from "@/features/lms/eligibility";
import { getParticipantAssignment } from "@/lib/queries/assignments";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/backend";

export async function submitAssignmentAction(assignmentId: string, rawUrl: string): Promise<ActionResult> {
  if (typeof assignmentId !== "string" || !assignmentId) {
    return { ok: false, error: "Penugasan tidak tersedia." };
  }

  const invalidUrl = { ok: false, error: "Gunakan tautan Google Drive, YouTube, atau GitHub yang valid." };
  if (typeof rawUrl !== "string" || !isValidFinalProjectUrl(rawUrl)) return invalidUrl;

  const url = new URL(rawUrl.trim());
  if (url.username || url.password) return invalidUrl;

  const supabase = await createSupabaseServerClient();
  const assignment = await getParticipantAssignment(supabase, assignmentId);
  if (!assignment) return { ok: false, error: "Penugasan tidak tersedia." };

  const availability = assignmentAvailability(assignment, Date.now());
  if (availability !== "open") {
    return {
      ok: false,
      error: availability === "upcoming" ? "Pengumpulan belum dibuka." : "Batas waktu pengumpulan sudah lewat.",
    };
  }

  const { error } = await supabase.from("assignment_submissions").upsert({
    assignment_id: assignment.id,
    registration_id: assignment.registrationId,
    submission_url: url.href,
  }, { onConflict: "assignment_id,registration_id" });

  if (error) return { ok: false, error: "Tautan gagal disimpan." };

  revalidatePath("/assignment");
  revalidatePath(`/assignment/${assignment.id}`);
  return { ok: true };
}
