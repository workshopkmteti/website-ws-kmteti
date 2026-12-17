"use client";

import { Plus, Send } from "lucide-react";
import { useActionState, useState } from "react";
import { submitAssignmentAction } from "@/actions/assignments";
import type { assignmentAvailability } from "@/features/assignments/availability";
import { LMS_BUTTON } from "@/components/lms-surfaces";
import type { ActionResult } from "@/types/backend";

type Props = {
  assignmentId: string;
  availability: ReturnType<typeof assignmentAvailability>;
  submissionUrl: string | null;
};

export default function AssignmentSubmissionForm({ assignmentId, availability, submissionUrl }: Props) {
  const [url, setUrl] = useState(submissionUrl ?? "");
  const [result, submit, pending] = useActionState<ActionResult | null, FormData>(
    async (_, formData) => submitAssignmentAction(assignmentId, String(formData.get("submissionUrl") ?? "")),
    null,
  );

  return (
    <section className="relative mt-5">
      <h2 className="text-xl sm:text-2xl lg:text-[29px]">Submit Your Work</h2>
      {availability === "open" ? (
        <form action={submit} className="mx-auto mt-3 max-w-[840px]">
          <p id="assignment-link-instructions" className="my-3 text-sm text-[#e6edf4] sm:text-base">
            Enter a Google Drive, YouTube, or GitHub link for your completed assignment.
          </p>
          <div className="rounded-2xl bg-linear-to-r from-[#c6c6c6] to-[#5e3786] p-3 sm:p-5">
            <label className="flex min-h-[154px] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-white/40 bg-white/10 px-3 py-4 text-center sm:min-h-[168px] sm:px-6">
              <Plus aria-hidden="true" className="size-7 text-[#17022c]" />
              <span className="text-sm font-semibold text-[#17022c] sm:text-base">Assignment link</span>
              <input
                type="url"
                name="submissionUrl"
                aria-describedby="assignment-link-instructions"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                required
                className="min-h-10 w-full min-w-0 rounded-xl border border-white/60 bg-[#17022c] px-3 py-2 text-sm text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={pending || !url.trim()}
            className={`${LMS_BUTTON} mt-3 disabled:cursor-not-allowed disabled:opacity-60`}
          >
            {pending ? "Saving…" : "Submit Your Work"}
            <Send aria-hidden="true" className="size-4" />
          </button>
        </form>
      ) : (
        <>
          <p className="my-3 text-sm text-[#e6edf4] sm:text-base">
            {availability === "upcoming" ? "Submissions have not opened yet." : "The submission deadline has passed."}
          </p>
          {submissionUrl && (
            <a
              href={submissionUrl}
              target="_blank"
              rel="noreferrer"
              className={LMS_BUTTON}
            >
              View submitted work
            </a>
          )}
        </>
      )}
      {result && (
        <p className="mt-3 text-sm text-[#D0C4D9]" role="status">
          {result.ok ? "Assignment link saved." : result.error}
        </p>
      )}
    </section>
  );
}
