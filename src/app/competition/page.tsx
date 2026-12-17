import DashboardShell from "@/components/DashboardShell";
import CompetitionView from "@/features/competition/components/CompetitionView";
import { getCompetitions } from "@/lib/queries/competitions";
import { getCurrentUserSummary } from "@/lib/queries/lms";

export const dynamic = "force-dynamic";

export default async function CompetitionPage() {
  const [competitions, user] = await Promise.all([getCompetitions(), getCurrentUserSummary()]);

  return (
    <DashboardShell activeHref="/competition" userName={user.name} userRole={user.role}>
      <CompetitionView competitions={competitions} userName={user.name} />
    </DashboardShell>
  );
}
