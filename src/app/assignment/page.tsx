import AssignmentList from "@/components/assignment/assignmentlist";
import { ASSIGNMENT_SHELL } from "@/components/assignment/styles";
import DashboardShell from "@/components/DashboardShell";
import { assignmentAvailability } from "@/features/assignments/availability";
import { listParticipantAssignments } from "@/lib/queries/assignments";
import { getCurrentUserSummary } from "@/lib/queries/lms";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AssignmentPage() {
  const supabase = await createSupabaseServerClient();
  const [user, assignments] = await Promise.all([
    getCurrentUserSummary(),
    listParticipantAssignments(supabase),
  ]);

  return (
    <DashboardShell
      activeHref="/assignment"
      userName={user.name}
      userRole={user.role}
      className={`${ASSIGNMENT_SHELL} xl:[&_.dashboard-content]:overflow-visible!`}
    >
      <AssignmentList assignments={assignments.map((assignment) => ({
        id: assignment.id,
        title: assignment.title,
        course: assignment.program_title,
        dueAt: assignment.due_at,
        createdAt: assignment.created_at,
        status: assignment.submission ? "Submitted"
          : assignmentAvailability(assignment) === "open" ? "In Progress" : "Not Started",
      }))} />
    </DashboardShell>
  );
}
