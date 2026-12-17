"use client";

import { useActionState, useState } from "react";
import { submitAssignmentAction } from "@/actions/assignments";
import type { assignmentAvailability } from "@/features/assignments/availability";
import type { ActionResult } from "@/types/backend";

type Props = {
  assignmentId: string;
  availability: ReturnType<typeof assignmentAvailability>;
  submissionUrl: string | null;
};

function UploadIcon() {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 16V4" />
      <path d="m7 9 5-5 5 5" />
      <path d="M4 16v4h16v-4" />
    </svg>
  );
}

export default function AssignmentSubmissionForm({ assignmentId, availability, submissionUrl }: Props) {
  const [url, setUrl] = useState(submissionUrl ?? "");
  const [result, submit, pending] = useActionState<ActionResult | null, FormData>(
    async (_, formData) => submitAssignmentAction(assignmentId, String(formData.get("submissionUrl") ?? "")),
    null,
  );

  return (
    <section className="mt-6">
      <h2 className="mb-2 text-xl font-semibold sm:text-2xl">Submit Your Work</h2>
      {availability === "open" ? (
        <form action={submit}>
          <p className="mb-4 text-sm text-[#A99AB8] sm:text-base">
            Enter a Google Drive, YouTube, or GitHub link for your completed assignment.
          </p>
          <label className="flex min-h-[150px] w-full flex-col items-center justify-center rounded-2xl border border-[#C6C6C6]/70 bg-gradient-to-r from-[#C6B4CE] to-[#5E3786] px-5 py-6 text-center text-white sm:min-h-[170px]">
            <UploadIcon />
            <span className="mt-3 text-sm font-medium sm:text-base">Assignment link</span>
            <input
              type="url"
              name="submissionUrl"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              required
              className="mt-2 w-full min-w-0 rounded-xl border border-[#5E3786] bg-[#17022C]/65 px-4 py-2 text-sm text-white focus-visible:outline-2 focus-visible:outline-white"
            />
          </label>
          <button
            type="submit"
            disabled={pending || !url.trim()}
            className="mt-4 rounded-xl border border-[#5E3786] bg-[#2A3559]/65 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5E3786]/40 disabled:cursor-not-allowed disabled:border-[#5E3786]/50 disabled:bg-[#2A3559]/35 disabled:text-[#A99AB8] sm:text-base"
          >
            {pending ? "Saving…" : "Submit Your Work"}
          </button>
        </form>
      ) : (
        <>
          <p className="mb-4 text-sm text-[#A99AB8] sm:text-base">
            {availability === "upcoming" ? "Submissions have not opened yet." : "The submission deadline has passed."}
          </p>
          {submissionUrl && (
            <a
              href={submissionUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#5E3786] bg-[#17022C]/50 px-4 py-2 text-sm text-[#E0D7E8] transition hover:bg-[#5E3786]/25"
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
