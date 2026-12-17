import DashboardShell from "@/components/DashboardShell";
import AdminDashboardView from "@/features/admin/AdminDashboardView";
import { getAdminBackupLogs } from "@/lib/queries/admin-backup";
import { getAdminParticipantsData, getAdminProgramLabels, getCurrentUserSummary } from "@/lib/queries/lms";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export default async function AdminPage() {
  const [user, participants, programLabels, backupLogs] = await Promise.all([
    getCurrentUserSummary(),
    getAdminParticipantsData(),
    getAdminProgramLabels(),
    getAdminBackupLogs(),
  ]);

  return (
    <DashboardShell activeHref="/admin" userName={user.name} userRole={user.role}>
      <AdminDashboardView initialParticipants={participants} programLabels={programLabels} backupLogs={backupLogs} />
    </DashboardShell>
  );
}
