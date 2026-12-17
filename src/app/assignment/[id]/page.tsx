import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import Background from "@/components/Background";
import Mascot from "@/components/Mascot";
import AssignmentSubmissionForm from "@/components/assignment/submissionform";
import { assignmentTiming, formatAssignmentDate } from "@/features/assignments/display";
import { getParticipantAssignment } from "@/lib/queries/assignments";
import { getCurrentUserSummary } from "@/lib/queries/lms";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function DownloadIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m7 10 5 5 5-5" />
      <path d="M12 15V3" />
    </svg>
  );
}

function StatusRow({
  label,
  value,
  last = false,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 py-2.5 ${
        last ? "" : "border-b border-white/10"
      }`}
    >
      <span className="text-sm text-[#A99AB8] sm:text-base">
        {label}
      </span>
      <span className="min-w-0 wrap-break-word text-right text-sm text-[#E0D7E8] sm:text-base">
        {value}
      </span>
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
    <DashboardShell activeHref="/assignment" userName={user.name} userRole={user.role}>
      <div className="relative z-10 mx-auto w-full max-w-[1440px]">
        {/* Back button */}
        <Link
          href="/assignment"
          className="mb-7 flex items-center gap-2 text-sm text-[#A99AB8] transition hover:text-white sm:text-base"
        >
          <svg
            width="21"
            height="21"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m15 18-6-6 6-6" />
            <path d="M9 12h12" />
          </svg>
          Back to Assignments
        </Link>

        {/* Assignment title and grade */}
        <section className="mb-8 mx-auto grid w-full max-w-[1200px] grid-cols-1 items-center gap-5 sm:grid-cols-[minmax(0,1fr)_190px] sm:gap-7">
          <div className="min-w-0 sm:pl-8">
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-[44px]">
              {assignment.title}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              {/* Opened at */}
              <div className="w-fit max-w-full rounded-2xl border border-[#5E3786] bg-gradient-to-r from-[#17022C] to-[#2A3559] px-4 py-2 shadow-[0_4px_10px_rgba(0,0,0,0.18)]">
                <p className="text-xs leading-4 text-[#A99AB8] sm:text-sm">
                  Opened at
                </p>
                <p className="text-sm leading-5 text-[#E0D7E8] sm:text-base">
                  {formatAssignmentDate(assignment.opened_at)}
                </p>
              </div>

              {/* Due date */}
              <div className="w-fit max-w-full rounded-2xl border border-[#5E3786] bg-gradient-to-r from-[#17022C] to-[#2A3559] px-5 py-2 shadow-[0_4px_10px_rgba(0,0,0,0.25)]">
                <p className="text-xs leading-4 text-[#A99AB8] sm:text-sm">
                  Due date
                </p>
                <p className="text-sm leading-5 text-[#E0D7E8] sm:text-base">
                  {formatAssignmentDate(assignment.due_at)}
                </p>
              </div>
            </div>
          </div>

          {/* Grade */}
          <div className="flex min-h-[145px] w-full flex-col items-center justify-center rounded-[26px] border border-[#5E3786] bg-gradient-to-b from-[#17022C] to-[#2A3559] px-5 py-5 shadow-[0_4px_10px_rgba(0,0,0,0.18)] sm:min-h-[160px]">
            <p className="text-sm tracking-[0.2em] text-[#D8D0E0] sm:text-base">
              GRADE
            </p>
            {submission?.grade != null ? (
              <p className="mt-1 text-5xl font-bold leading-none text-white">{submission.grade}</p>
            ) : (
              <p className="mt-1 text-sm text-[#A99AB8]">Not graded</p>
            )}
          </div>
        </section>

        {/* Main content */}
        <section className="relative mx-auto w-full max-w-[1200px] rounded-[24px] border border-[#C6C6C6]/70 bg-gradient-to-br from-[#17022C]/90 via-[#241637]/95 to-[#2A3559]/95 p-4 shadow-[0_4px_10px_rgba(0,0,0,0.18)] sm:p-6 lg:p-7">

          <div className="absolute left-[68%] top-0 z-20 h-24 w-24 -translate-x-1/2 -translate-y-1/2 sm:h-68 sm:w-68">
            <Mascot pose="happy" className="!h-full !w-full" />
          </div>

          <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-8">
            <div className="min-w-0">
              {/* Instructions */}
              <section>
                <h2 className="mb-3 text-xl font-semibold sm:text-2xl">
                  Assignment Instructions
                </h2>

                <div className="rounded-2xl border border-[#5E3786] bg-[#17022C]/60 px-4 py-3 sm:px-5">
                  <p className="whitespace-pre-wrap text-sm leading-6 text-[#D0C4D9] sm:text-base">
                    {assignment.instruction}
                  </p>
                </div>
              </section>

              {assignment.attachment_url && (
                <section className="mt-5">
                  <h3 className="mb-2 text-base font-medium text-white sm:text-lg">Assignment File</h3>
                  <a
                    href={assignment.attachment_url}
                    download
                    className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#5E3786] bg-[#17022C]/50 px-4 py-2 text-sm text-[#E0D7E8] transition hover:bg-[#5E3786]/25"
                  >
                    <DownloadIcon />
                    Download File
                  </a>
                </section>
              )}

              <AssignmentSubmissionForm
                assignmentId={assignment.id}
                availability={availability}
                submissionUrl={submission?.submission_url ?? null}
              />

              {/* Submission status — centered under Submit Your Work */}
              <section className="mt-8">
                <h2 className="mb-3 text-center text-xl font-semibold sm:text-2xl">
                  Submission Status
                </h2>

                <div className="mx-auto w-full max-w-[460px] rounded-2xl border border-[#C6C6C6]/60 bg-gradient-to-br from-[#17022C]/85 to-[#2A3559]/75 px-4 py-2 shadow-[0_4px_10px_rgba(0,0,0,0.18)] sm:px-5">
                  <StatusRow
                    label="Submission status"
                    value={submission ? "Submitted" : "Not submitted"}
                  />
                  <StatusRow
                    label="Grade status"
                    value={submission?.grade != null ? "Graded" : "Not graded"}
                  />
                  {submission && (
                    <StatusRow label="Last modified" value={formatAssignmentDate(submission.updated_at)} />
                  )}
                  <StatusRow
                    label="Time remaining"
                    value={remaining}
                    last
                  />
                </div>
              </section>
              <section className="min-w-0">
                <h2 className="mb-3 text-center text-xl font-semibold sm:text-2xl">Feedback</h2>
                <div className="mx-auto w-full max-w-[460px] rounded-2xl border border-[#C6C6C6]/60 bg-gradient-to-br from-[#17022C]/85 to-[#2A3559]/75 px-4 py-2 shadow-[0_4px_10px_rgba(0,0,0,0.18)] sm:px-5">
                  {submission?.graded_at && (
                    <StatusRow label="Grade on" value={formatAssignmentDate(submission.graded_at)} last={!submission.graded_by} />
                  )}
                  {submission?.graded_by && <StatusRow label="Grade by" value="Admin" last />}
                  <p className="whitespace-pre-wrap wrap-break-word py-2.5 text-sm text-[#E0D7E8] sm:text-base">
                    {submission?.feedback || "No feedback yet."}
                  </p>
                </div>
              </section>
            </div>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
