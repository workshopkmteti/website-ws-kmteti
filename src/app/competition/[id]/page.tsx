import { notFound } from "next/navigation";
import BackLink from "@/components/BackLink";
import Header from "@/components/Header";
import Mascot from "@/components/Mascot";
import { LMS_BACKGROUND, LMS_BUTTON, LMS_SURFACE } from "@/components/lms-surfaces";
import { guidebookPreviewUrl, timeRemaining } from "@/features/competition/summary";
import { getCompetitionDetail } from "@/lib/queries/competitions";

export const dynamic = "force-dynamic";

const SURFACE_CLASS = `${LMS_SURFACE} rounded-2xl border shadow-[0_4px_10px_#0004]`;

function ChevronDownIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="size-5 shrink-0" aria-hidden>
      <path
        d="m6 9 6 6 6-6"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="origin-center transition-transform group-open:rotate-180"
      />
    </svg>
  );
}

function ExternalLinkIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="size-4 shrink-0" aria-hidden>
      <path
        d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h6"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default async function CompetitionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const competition = await getCompetitionDetail(id);
  if (!competition) notFound();

  return (
    <div className={`${LMS_BACKGROUND} relative min-h-screen lg:[&>header]:top-[75px] lg:[&>header]:w-[682px]`}>
      <Header />

      <main className="relative mx-auto flex w-[calc(100%-24px)] max-w-[1164px] flex-col gap-5 pt-24 pb-16 font-sans sm:w-[calc(100%-48px)] sm:pt-28 lg:pt-[163px] lg:pb-24">
        <BackLink href="/competition" label="Back to competitions" />

        <header className="flex items-center gap-5 lg:mb-10">
          <div aria-hidden="true" className={`${LMS_SURFACE} hidden h-[147px] w-[156px] shrink-0 rounded-[28px] border-2 lg:block`} />
          <div className="flex min-w-0 flex-col items-start gap-2">
            <h1 className="text-3xl leading-tight font-bold wrap-break-word text-white uppercase sm:text-4xl lg:text-5xl">
              {competition.title}
            </h1>
            <span className={`${SURFACE_CLASS} min-w-24 px-4 py-1 text-center text-sm text-[#e6edf4]`}>
              {competition.status}
            </span>
          </div>
        </header>

        <section className={`${LMS_SURFACE} relative flex flex-col gap-5 rounded-3xl border-2 px-4 py-6 sm:px-8 lg:rounded-[44px] lg:border-[3px] lg:px-[42px] lg:pt-6 lg:pb-10`}>
          <Mascot
            pose="happy"
            className="absolute -top-[145px] right-[19%] hidden h-[333px]! w-[255px]! overflow-visible lg:block"
          />
          <h2 className="relative text-center text-xl font-bold text-white sm:text-2xl lg:text-[29px]">
            About
          </h2>

          <p className={`${SURFACE_CLASS} relative px-4 py-3 text-start font-mono text-sm leading-snug wrap-break-word whitespace-pre-wrap text-[#e6edf4] sm:text-base`}>
            {competition.about || "No competition description available."}
          </p>

          {competition.guidebookUrl && (
            <details className="group">
              <summary
                className={`${LMS_BUTTON} cursor-pointer list-none sm:min-w-[220px] [&::-webkit-details-marker]:hidden`}
              >
                Open Guidebook
                <ChevronDownIcon />
              </summary>
              <div className={`${SURFACE_CLASS} mt-4 flex flex-col gap-3 p-3 sm:p-4`}>
                <iframe
                  src={guidebookPreviewUrl(competition.guidebookUrl)}
                  title="Guidebook preview"
                  loading="lazy"
                  className="h-[55vh] w-full rounded-xl border-0 bg-[#0f0120]"
                />
                <a
                  href={competition.guidebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 self-end text-xs text-[#e6edf4] underline underline-offset-4 hover:no-underline sm:text-sm"
                >
                  Open in new tab
                  <ExternalLinkIcon />
                </a>
              </div>
            </details>
          )}

          <div className="mx-auto mt-2 w-full max-w-[840px]">
            <h2 className="mb-3 text-xl text-white sm:text-2xl lg:text-[29px]">Competition Status</h2>
            <dl className={`${SURFACE_CLASS} mx-auto grid w-full max-w-[525px] gap-x-3 gap-y-1 px-4 py-3 text-sm text-[#e6edf4] sm:grid-cols-[auto_minmax(0,1fr)] sm:px-6 sm:text-base`}>
              <dt>Time remaining</dt>
              <dd className="wrap-break-word sm:before:mr-1.5 sm:before:content-[':']">{timeRemaining(competition.dueAt)}</dd>
            </dl>
          </div>
        </section>
      </main>
    </div>
  );
}
