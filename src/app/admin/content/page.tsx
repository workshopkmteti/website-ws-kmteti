import { redirect } from "next/navigation";
import DashboardShell from "@/components/DashboardShell";
import AdminContentView from "@/features/admin-content/AdminContentView";
import { getAdminContentData } from "@/lib/queries/admin-content";
import { getCurrentUserSummary } from "@/lib/queries/lms";

export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  const content = await getAdminContentData();
  if ("error" in content) {
    if (content.error === "Unauthorized") redirect("/auth/login?next=%2Fadmin%2Fcontent");
    if (content.error === "Forbidden") redirect("/dashboard");
  }

  const user = await getCurrentUserSummary();

  return (
    <DashboardShell activeHref="/admin" userName={user.name} userRole={user.role}>
      {"data" in content ? (
        <AdminContentView data={content.data} />
      ) : (
        <p role="alert" className="rounded-[10px] border border-white/6 bg-[#110F2E] p-4 text-rose-300">
          {content.error}
        </p>
      )}
    </DashboardShell>
  );
}
