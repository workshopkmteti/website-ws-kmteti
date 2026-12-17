import type { createSupabaseServerClient } from "@/lib/supabase/server";

type SupabaseServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

type AssignmentSubmission = {
  registration_id: string;
  submission_url: string;
  grade: number | null;
  feedback: string | null;
  graded_at: string | null;
  graded_by: string | null;
  updated_at: string;
};

type AssignmentRow = {
  id: string;
  program_title: string;
  title: string;
  instruction: string;
  opened_at: string;
  due_at: string;
  attachment_url: string | null;
  created_at: string;
  assignment_submissions: AssignmentSubmission[];
};

export type ParticipantAssignment = Omit<AssignmentRow, "assignment_submissions"> & {
  registrationId: string;
  submission: AssignmentSubmission | null;
};

const ASSIGNMENT_SELECT = `
  id, program_title, title, instruction, opened_at, due_at, attachment_url, created_at,
  assignment_submissions(registration_id, submission_url, grade, feedback, graded_at, graded_by, updated_at)
`;

async function getParticipantAssignments(
  supabase: SupabaseServerClient,
  assignmentId?: string,
): Promise<ParticipantAssignment[]> {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return [];

  const { data: registrations } = await supabase
    .from("registrations")
    .select("id, program_title")
    .eq("user_id", user.id)
    .eq("payment_status", "approved");

  if (!registrations?.length) return [];

  const registrationByProgram = new Map(registrations.map(({ id, program_title }) => [program_title, id]));
  let query = supabase
    .from("assignments")
    .select(ASSIGNMENT_SELECT)
    .in("program_title", [...registrationByProgram.keys()])
    .in("assignment_submissions.registration_id", [...registrationByProgram.values()]);

  if (assignmentId !== undefined) query = query.eq("id", assignmentId);

  const { data } = await query;
  return ((data ?? []) as AssignmentRow[]).flatMap(({ assignment_submissions, ...assignment }) => {
    const registrationId = registrationByProgram.get(assignment.program_title);
    if (!registrationId) return [];

    return [{
      ...assignment,
      registrationId,
      submission: assignment_submissions.find((row) => row.registration_id === registrationId) ?? null,
    }];
  });
}

export async function listParticipantAssignments(supabase: SupabaseServerClient): Promise<ParticipantAssignment[]> {
  return getParticipantAssignments(supabase);
}

export async function getParticipantAssignment(
  supabase: SupabaseServerClient,
  assignmentId: string,
): Promise<ParticipantAssignment | null> {
  const [assignment] = await getParticipantAssignments(supabase, assignmentId);
  return assignment ?? null;
}
