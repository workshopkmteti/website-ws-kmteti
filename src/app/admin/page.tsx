import DashboardShell from "@/components/DashboardShell";
import AdminDashboardView from "@/features/admin/AdminDashboardView";
import { getAdminParticipantsData, getAdminProgramLabels, getCurrentUserSummary } from "@/lib/queries/lms";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [user, participants, programLabels] = await Promise.all([
    getCurrentUserSummary(),
    getAdminParticipantsData(),
    getAdminProgramLabels(),
  ]);

  return (
    <DashboardShell activeHref="/admin" userName={user.name} userRole={user.role}>
      <AdminDashboardView initialParticipants={participants} programLabels={programLabels} />
    </DashboardShell>
  );
}
