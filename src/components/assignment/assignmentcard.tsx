import { ChevronRight, Hourglass } from "lucide-react";
import Link from "next/link";
import { LMS_SURFACE } from "@/components/lms-surfaces";
import { formatAssignmentDate } from "@/features/assignments/display";

export type AssignmentStatus = "Not Started" | "In Progress" | "Submitted";

export type AssignmentListItem = {
  id: string;
  title: string;
  course: string;
  dueAt: string;
  createdAt: string;
  status: AssignmentStatus;
};

const badgeClass =
  "inline-flex items-center justify-center rounded-xl border border-[#c6c6c6]/60 bg-[#17022c]/55 font-[family-name:var(--font-quicksand)] text-sm font-bold text-[#e6edf4] shadow-[0_3px_8px_#0004]";

export default function AssignmentCard({ assignment }: { assignment: AssignmentListItem }) {
  return (
    <article
      className={`${LMS_SURFACE} flex w-full flex-col gap-3 rounded-[20px] border-2 px-4 py-3 text-white sm:min-h-[121px] sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:rounded-[26px] sm:px-7`}
    >
      <div className="min-w-0 wrap-break-word">
        <h2 className="text-xl leading-tight font-bold sm:text-[30px]">
          {assignment.title}
        </h2>

        <p className="mt-1.5 text-sm leading-tight text-[#e6edf4] sm:text-[19px]">
          Course: {assignment.course}
        </p>

        <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-tight text-[#e6edf4] sm:text-[15px]">
          <Hourglass aria-hidden="true" className="size-3.5 shrink-0" />
          <span>Due: {formatAssignmentDate(assignment.dueAt)}</span>
        </p>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2 sm:flex-col sm:items-end">
        <span className={`${badgeClass} min-h-8 min-w-[132px] px-4`}>
          {assignment.status}
        </span>
        <Link
          href={`/assignment/${assignment.id}`}
          aria-label={`View details for ${assignment.title}`}
          className={`${badgeClass} h-8 w-[62px] transition hover:bg-[#5e3786] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:h-6`}
        >
          <ChevronRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>
    </article>
  );
}
