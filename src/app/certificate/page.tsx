import DashboardShell from "@/components/DashboardShell";
import CertificateView from "@/features/lms/CertificateView";
import { getCertificateDataForUser, getCurrentUserSummary } from "@/lib/queries/lms";

export const dynamic = "force-dynamic";

export default async function CertificatePage() {
  const [user, registrations] = await Promise.all([
    getCurrentUserSummary(),
    getCertificateDataForUser(),
  ]);

  return (
    <DashboardShell activeHref="/certificate" userName={user.name} userRole={user.role}>
      <CertificateView registrations={registrations} />
    </DashboardShell>
  );
}
