import { Suspense } from "react";
import { CourseLoading } from "@/components/CoursePanel";
import DashboardShell from "@/components/DashboardShell";
import RegisterForm from "@/components/RegisterForm";
import { getCurrentUserSummary, getOpenProgramsData } from "@/lib/queries/lms";

export const dynamic = "force-dynamic";

type CourseRegisterPageProps = {
  searchParams?: Promise<{ q?: string | string[] }>;
};

export default async function CourseRegisterPage({ searchParams }: CourseRegisterPageProps) {
  const [user, courses, resolvedParams] = await Promise.all([
    getCurrentUserSummary(),
    getOpenProgramsData(),
    searchParams ?? Promise.resolve({} as { q?: string | string[] }),
  ]);
  const rawQuery = resolvedParams?.q;
  const initialQuery = Array.isArray(rawQuery) ? (rawQuery[0] ?? "") : (rawQuery ?? "");

  return (
    <DashboardShell activeHref="/course/register" userName={user.name} userRole={user.role}>
      <div className="mx-auto w-full pt-3 pb-5 lg:w-[calc(100%-5rem)] lg:pt-20 lg:pb-32 xl:w-[calc(100%-6rem)]">
        <Suspense fallback={<CourseLoading />}>
          <RegisterForm initialCourses={courses} initialQuery={initialQuery} />
        </Suspense>
      </div>
    </DashboardShell>
  );
}
