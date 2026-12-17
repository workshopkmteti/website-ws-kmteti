import DashboardShell from "@/components/DashboardShell";
import ScheduleList from "@/components/ScheduleList";
import { getUpcomingSchedule } from "@/lib/queries/dashboard";
import { getCurrentUserSummary } from "@/lib/queries/lms";

export const dynamic = "force-dynamic";

export default async function SchedulePage() {
  const [user, schedule] = await Promise.all([getCurrentUserSummary(), getUpcomingSchedule()]);

  return (
    <DashboardShell activeHref="/dashboard" userName={user.name} userRole={user.role}>
      <ScheduleList entries={schedule} showAllHref="/jadwal" title="Jadwal Pelatihan" />
    </DashboardShell>
  );
}
