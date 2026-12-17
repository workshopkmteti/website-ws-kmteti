import DashboardShell from "@/components/DashboardShell";
import HeroBanner from "@/components/HeroBanner";
import StatCardGrid from "@/components/StatCardGrid";
import ScheduleList from "@/components/ScheduleList";
import AnnouncementList from "@/components/AnnouncementList";
import { getGreetingByHour } from "@/features/dashboard/summary";
import { getDashboardData } from "@/lib/queries/dashboard";
import { getCurrentUserSummary } from "@/lib/queries/lms";

export const dynamic = "force-dynamic";

function currentHourInJakarta(): number {
  return Number(
    new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Jakarta" }),
  );
}

export default async function DashboardPage() {
  const [user, data] = await Promise.all([getCurrentUserSummary(), getDashboardData()]);

  return (
    <DashboardShell
      activeHref="/dashboard"
      userName={user.name}
      userRole={user.role}
      notificationCount={data.announcements.length}
    >
      <HeroBanner
        userName={user.name}
        greeting={getGreetingByHour(currentHourInJakarta())}
        tagline="Rise and shine to keep growing."
        eventTitle={data.openProgramTag ?? "Pelatihan KMTETI"}
        eventDesc={data.openProgramTag ? "is now open for registration!" : "will open soon!"}
        eventHref="/course/register"
      />
      <StatCardGrid cards={data.stats} />
      <div className="grid min-w-0 gap-3 @4xl:grid-cols-[1.12fr_1fr]">
        <ScheduleList entries={data.schedule} showAllHref="/jadwal" title="Jadwal Selanjutnya" preview />
        <AnnouncementList items={data.announcements} showAllHref="/pengumuman" title="Pengumuman" preview />
      </div>
    </DashboardShell>
  );
}
