import { ArrowLeft, Download, Hourglass } from "lucide-react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import Background from "@/components/Background";
import Mascot from "@/components/Mascot";
import { LMS_BUTTON, LMS_SURFACE } from "@/components/lms-surfaces";
import { ASSIGNMENT_SHELL } from "@/components/assignment/styles";
import AssignmentSubmissionForm from "@/components/assignment/submissionform";
import { assignmentTiming, formatAssignmentDate } from "@/features/assignments/display";
import { getParticipantAssignment } from "@/lib/queries/assignments";
import { getCurrentUserSummary } from "@/lib/queries/lms";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const statusPanel = `${LMS_SURFACE} mx-auto w-full max-w-[492px] space-y-2 rounded-2xl border px-4 py-3 text-[#e6edf4] shadow-[0_4px_10px_#0004] sm:px-6 sm:py-4`;

function StatusRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-x-3 gap-y-0.5 text-sm sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] sm:text-base">
      <dt>{label}</dt>
      <dd className="wrap-break-word text-[#e6edf4]/85 sm:before:mr-1.5 sm:before:content-[':']">{value}</dd>
    </div>
  );
}

export default async function AssignmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const [user, assignment] = await Promise.all([
    getCurrentUserSummary(),
    getParticipantAssignment(supabase, id),
  ]);

  if (!assignment) {
    return (
      <main className="relative flex min-h-screen items-center justify-center bg-[#17022C] px-5 text-white">
        <Background />
        <div className="relative z-10 text-center">
          <h1 className="text-2xl font-bold">Assignment not found</h1>
          <Link
            href="/assignment"
            className="mt-4 inline-flex rounded-xl border border-[#5E3786] px-5 py-2 text-sm transition hover:bg-white/10"
          >
            Back to Assignments
          </Link>
        </div>
      </main>
    );
  }

  const { availability, remaining } = assignmentTiming(assignment);
  const { submission } = assignment;

  return (
    <DashboardShell activeHref="/assignment" userName={user.name} userRole={user.role} className={ASSIGNMENT_SHELL}>
      <div className="relative mx-auto w-full max-w-[1164px] font-sans text-white">
        <Link
          href="/assignment"
          className="mb-4 inline-flex min-h-8 items-center gap-2 rounded text-sm text-[#e6edf4] transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to Assignments
        </Link>

        <header className="mb-8 grid items-center gap-3 lg:mb-[68px] lg:grid-cols-[minmax(0,1fr)_200px] xl:grid-cols-[156px_minmax(0,1fr)_227px] xl:gap-5">
          <div aria-hidden="true" className={`${LMS_SURFACE} hidden h-[147px] rounded-[28px] border-2 xl:block`} />
          <div className="min-w-0">
            <h1 className="text-3xl leading-tight font-bold wrap-break-word uppercase sm:text-4xl xl:text-5xl">
              {assignment.title}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <p className={`${LMS_SURFACE} max-w-full rounded-xl border px-3 py-1.5 text-xs text-[#e6edf4] sm:text-sm`}>
                Opened: <time dateTime={assignment.opened_at}>{formatAssignmentDate(assignment.opened_at)}</time>
              </p>
              <p className={`${LMS_SURFACE} flex max-w-full items-start gap-1.5 rounded-xl border px-3 py-1.5 text-xs text-[#e6edf4] sm:text-sm`}>
                <Hourglass aria-hidden="true" className="size-4 shrink-0" />
                <span>Due: <time dateTime={assignment.due_at}>{formatAssignmentDate(assignment.due_at)}</time></span>
              </p>
            </div>
          </div>

          <div className={`${LMS_SURFACE} flex w-fit flex-wrap items-center gap-2 rounded-[22px] border-2 px-4 py-2 lg:min-h-[100px] lg:w-full lg:flex-col lg:justify-center lg:gap-0`}>
            <p className="text-base leading-tight lg:text-[28px]">GRADE</p>
            {submission?.grade != null ? (
              <p className="font-mono text-3xl leading-none font-bold lg:text-5xl">{submission.grade}</p>
            ) : (
              <p className="text-sm text-[#e6edf4] lg:text-lg">Not graded</p>
            )}
          </div>
        </header>

        <div className={`${LMS_SURFACE} relative rounded-[24px] border-2 px-4 py-5 sm:px-7 lg:rounded-[44px] lg:border-[3px] lg:px-[44px] lg:py-7`}>
          <Mascot
            pose="happy"
            className="absolute -top-[145px] right-[19%] hidden h-[333px]! w-[255px]! overflow-visible xl:block"
          />

          <section className="relative">
            <h2 className="mb-2 text-xl sm:text-2xl lg:text-[29px]">Instruction</h2>
            <p className={`${LMS_SURFACE} rounded-2xl border px-4 py-2 text-sm leading-snug wrap-break-word whitespace-pre-wrap text-[#e6edf4] sm:text-lg`}>
              {assignment.instruction}
            </p>
          </section>

          {assignment.attachment_url && (
            <a
              href={assignment.attachment_url}
              download
              className={`${LMS_BUTTON} relative mt-4 sm:min-w-[220px]`}
            >
              Download File
              <Download aria-hidden="true" className="size-4" />
            </a>
          )}

          <AssignmentSubmissionForm
            assignmentId={assignment.id}
            availability={availability}
            submissionUrl={submission?.submission_url ?? null}
          />

          <div className="mx-auto mt-5 max-w-[840px] space-y-5 pb-4">
            <section>
              <h2 className="mb-3 text-xl sm:text-2xl lg:text-[29px]">Submission Status</h2>
              <dl className={statusPanel}>
                <StatusRow label="Submission status" value={submission ? "Submitted" : "Not submitted"} />
                <StatusRow label="Grade status" value={submission?.grade != null ? "Graded" : "Not graded"} />
                {submission && (
                  <StatusRow label="Last modified" value={formatAssignmentDate(submission.updated_at)} />
                )}
                <StatusRow label="Time remaining" value={remaining} />
              </dl>
            </section>

            <section>
              <h2 className="mb-3 text-xl sm:text-2xl lg:text-[29px]">Feedback</h2>
              <div className={statusPanel}>
                {(submission?.graded_at || submission?.graded_by) && (
                  <dl className="space-y-2">
                    {submission.graded_at && (
                      <StatusRow label="Grade on" value={formatAssignmentDate(submission.graded_at)} />
                    )}
                    {submission.graded_by && <StatusRow label="Grade by" value="Admin" />}
                  </dl>
                )}
                <p className="text-sm wrap-break-word whitespace-pre-wrap sm:text-base">
                  {submission?.feedback || "No feedback yet."}
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
