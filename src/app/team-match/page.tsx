import type { Metadata } from "next";
import DashboardShell from "@/components/DashboardShell";
import TeamMatchContainer from "@/features/team-match/components/TeamMatchContainer";
import { getCurrentUserSummary } from "@/lib/queries/lms";
import { getTeamMatchData } from "@/lib/queries/team-match";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Team Match",
  description: "Buat atau gabung dengan tim Anda dan periksa ketersediaan tim pada program Workshop KMTETI.",
};

export default async function TeamMatchPage() {
  const [user, teamMatchData] = await Promise.all([
    getCurrentUserSummary(),
    getTeamMatchData(),
  ]);

  return (
    <DashboardShell activeHref="/team-match" userName={user.name} userRole={user.role} className="bg-[#333]">
      <TeamMatchContainer
        initialTeams={teamMatchData.teams}
        initialCurrentTeam={teamMatchData.currentTeam}
      />
    </DashboardShell>
  );
}
