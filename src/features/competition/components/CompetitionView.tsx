"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { registerCompetitionAction } from "@/actions/competition";
import type { ActionResult } from "@/types/backend";
import SearchControls, { type SearchState } from "@/components/SearchControls";
import {
  COMPETITION_STATUSES,
  formatDue,
  searchCompetitions,
  type CompetitionSummary,
} from "@/features/competition/summary";

const SORT_OPTIONS = [
  { value: "due" as const, label: "Due date" },
  { value: "title" as const, label: "Title" },
];

const CARD_CLASS =
  "flex min-h-[148px] flex-col justify-center gap-4 rounded-3xl bg-[#d9d9d9] px-5 py-5 text-[#222] sm:rounded-[30px] sm:px-8 lg:min-h-[305px] lg:px-10";

const PANEL_CLASS =
  "mt-2 flex flex-col items-center justify-center rounded-2xl border border-[#d9d9d9] px-4 py-4";

const BUTTON_CLASS =
  "w-full rounded-[14px] border-[1.5px] border-[#c6c6c6] bg-gradient-to-b from-[#2a4580] via-[#172b59] to-[#0c1836] px-7 py-2.5 text-center font-[family-name:var(--font-montserrat)] text-sm font-semibold tracking-wide text-[#e6edf4] shadow-[0_0_16px_4px_rgba(1,29,62,0.36),inset_2px_4px_4px_0_rgba(0,0,0,0.25)] transition-all hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.98] sm:w-fit";

function ChevronRightIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 18 18" fill="none" className={`size-[18px] shrink-0 ${className}`} aria-hidden>
      <path
        d="M6.75 13.5L11.25 9L6.75 4.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CardBody({ title, event, status }: CompetitionSummary) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 sm:items-center">
      <div className="min-w-0 wrap-break-word">
        <h2 className="text-xl leading-snug font-bold text-[#222] sm:text-2xl lg:text-3xl">{title}</h2>
        <p className="mt-1 text-sm text-[#333] sm:text-lg">Event: {event}</p>
      </div>
      <span className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#333] px-3 py-1.5 text-sm font-semibold">
        {status}
        <ChevronRightIcon className="hidden transition-transform group-open:rotate-90 [summary_&]:block" />
      </span>
    </div>
  );
}

function RegisterCompetitionForm({ slug }: { slug: string }) {
  const [result, action, isPending] = useActionState(
    (_previousResult: ActionResult, formData: FormData) => registerCompetitionAction(formData),
    { ok: true },
  );

  return (
    <form action={action} className="flex w-full flex-col items-center">
      <input type="hidden" name="slug" value={slug} />
      <button type="submit" disabled={isPending} className={BUTTON_CLASS}>
        REGISTER
      </button>
      {result.error && <p role="alert" className="mt-2 text-sm text-[#e6edf4]">{result.error}</p>}
    </form>
  );
}

function CompetitionRow(competition: CompetitionSummary) {
  return (
    <article>
      <p className="mb-4 text-base leading-tight font-bold text-white uppercase sm:text-xl lg:mb-5 lg:text-[29px]">
        <time dateTime={competition.dueAt}>Due: {formatDue(competition.dueAt)}</time>
      </p>
      {competition.status === "Closed" || competition.status === "Upcoming" ? (
        <div className={CARD_CLASS}>
          <CardBody {...competition} />
        </div>
      ) : (
        <details className="group">
          <summary
            className={`${CARD_CLASS} cursor-pointer list-none transition-colors hover:bg-[#ebebeb] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white [&::-webkit-details-marker]:hidden`}
          >
            <CardBody {...competition} />
          </summary>
          <div className={PANEL_CLASS}>
            {competition.status === "Ongoing" ? (
              <RegisterCompetitionForm slug={competition.slug} />
            ) : (
              <Link href={`/competition/${competition.slug}`} className={BUTTON_CLASS}>
                GO TO COMPETITION
              </Link>
            )}
          </div>
        </details>
      )}
    </article>
  );
}

export default function CompetitionView({ competitions }: { competitions: CompetitionSummary[] }) {
  const [search, setSearch] = useState<SearchState>({ query: "", filter: "All", sort: "due" });
  const visible = useMemo(
    () => searchCompetitions(competitions, { query: search.query, status: search.filter, sort: search.sort }),
    [competitions, search],
  );

  return (
    <div className="relative mx-auto flex w-full max-w-[1158px] flex-col items-center gap-6 pb-12 font-sans sm:gap-8 lg:gap-10">
      <h1 className="text-center text-2xl leading-tight font-bold text-white uppercase sm:text-4xl lg:text-5xl">
        Your Competitions
      </h1>

      <SearchControls
        state={search}
        onChange={setSearch}
        filterOptions={COMPETITION_STATUSES}
        sortOptions={SORT_OPTIONS}
      />

      <section aria-label="Competitions" className="mt-2 flex w-full flex-col gap-7 sm:gap-12 lg:mt-5 lg:gap-[86px]">
        <AnimatePresence initial={false} mode="popLayout">
          {visible.map((competition) => (
            <motion.div
              key={competition.slug}
              layout
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
            >
              <CompetitionRow {...competition} />
            </motion.div>
          ))}
        </AnimatePresence>
        {visible.length === 0 && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="py-16 text-center text-xl text-white"
          >
            No competitions found.
          </motion.p>
        )}
      </section>
    </div>
  );
}
