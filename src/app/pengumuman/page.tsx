import DashboardShell from "@/components/DashboardShell";
import AnnouncementList from "@/components/AnnouncementList";
import { getLatestAnnouncements } from "@/lib/queries/dashboard";
import { getCurrentUserSummary } from "@/lib/queries/lms";

export const dynamic = "force-dynamic";

export default async function AnnouncementsPage() {
  const [user, announcements] = await Promise.all([
    getCurrentUserSummary(),
    getLatestAnnouncements(),
  ]);

  return (
    <DashboardShell activeHref="/pengumuman" userName={user.name} userRole={user.role}>
      <AnnouncementList items={announcements} showAllHref="/pengumuman" title="Semua Pengumuman" />
    </DashboardShell>
  );
}
