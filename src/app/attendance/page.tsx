import DashboardShell from "@/components/DashboardShell";
import AttendanceDashboard from "@/components/attendance/AttendanceDashboard";
import { getAttendanceData } from "@/lib/queries/attendance";
import { getCurrentUserSummary } from "@/lib/queries/lms";

export const dynamic = "force-dynamic";

export default async function AttendancePage() {
  const [user, attendance] = await Promise.all([getCurrentUserSummary(), getAttendanceData()]);

  return (
    <DashboardShell activeHref="/attendance" userName={user.name} userRole={user.role}>
      <AttendanceDashboard {...attendance} />
    </DashboardShell>
  );
}
