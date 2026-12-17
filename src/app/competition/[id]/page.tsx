import { notFound } from "next/navigation";
import BackLink from "@/components/BackLink";
import Background from "@/components/Background";
import Header from "@/components/Header";
import Mascot from "@/components/Mascot";
import { guidebookPreviewUrl, timeRemaining } from "@/features/competition/summary";
import { getCompetitionDetail } from "@/lib/queries/competitions";

export const dynamic = "force-dynamic";

const SURFACE_CLASS =
  "rounded-[20px] border-2 border-[#c6c6c6] bg-gradient-to-b from-[#16012b] to-[#262a50] shadow-[0_4px_10px_0_rgba(0,0,0,0.25)]";

const ACTION_CLASS = `${SURFACE_CLASS} inline-flex w-full items-center justify-center gap-2 bg-[#18022c] bg-none px-5 py-3 font-[family-name:var(--font-quicksand)] text-base font-bold tracking-[0.001em] text-[#e6edf4] transition-colors hover:bg-[#2a0451] sm:w-fit sm:px-6 sm:text-lg lg:px-8 lg:py-3.5 lg:text-2xl`;

function ChevronDownIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="size-6 shrink-0 lg:size-[27px]" aria-hidden>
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
    <div className="relative min-h-screen overflow-x-hidden">
      <Background />
      <Header />

      <main className="relative mx-auto flex w-[min(1551px,94%)] flex-col gap-6 pt-24 pb-16 sm:gap-8 sm:pt-32 sm:pb-20 lg:pt-40 lg:pb-24">
        <BackLink href="/competition" label="Back to competitions" />

        <div className="flex flex-col items-start gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col items-start gap-2 sm:gap-3">
            <h1 className="text-2xl font-bold text-white uppercase sm:text-4xl md:text-5xl lg:text-[64px]">
              {competition.title}
            </h1>
            <span className="rounded-2xl border border-[#c6c6c6] bg-[#18022c] px-6 py-1.5 text-sm text-[#e6edf4] shadow-[0_4px_10px_0_rgba(0,0,0,0.25)] sm:px-8 sm:py-2 sm:text-base lg:text-xl">
              {competition.status}
            </span>
          </div>
          <div className="flex items-center gap-6">
            <Mascot pose="happy" className="hidden w-56 lg:block" />
          </div>
        </div>

        <section className="flex flex-col gap-6 rounded-3xl border-2 border-[#c6c6c6] bg-gradient-to-b from-[#16012b] to-[#262a50] px-4 py-6 sm:gap-8 sm:rounded-[30px] sm:px-8 sm:py-8 lg:rounded-[60px] lg:border-4 lg:px-16 lg:py-12">
          <h2 className="text-center text-xl font-bold text-white sm:text-2xl lg:text-[39px]">
            About
          </h2>

          <p
            className={`${SURFACE_CLASS} px-5 py-4 text-center font-mono text-xs leading-relaxed tracking-[0.4px] text-[#e6edf4] sm:px-8 sm:py-6 sm:text-sm lg:text-xl`}
          >
            {competition.about || "No competition description available."}
          </p>

          {competition.guidebookUrl && (
            <details className="group">
              <summary
                className={`${ACTION_CLASS} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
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

          <h2
            className="text-xl text-white sm:text-2xl lg:text-[39px]"
          >
            Competition Status
          </h2>

          <dl
            className={`${SURFACE_CLASS} mx-auto grid w-full max-w-[698px] grid-cols-[auto_1fr] gap-x-4 gap-y-2 px-5 py-4 text-xs text-[#e6edf4] sm:gap-y-3 sm:px-8 sm:py-6 sm:text-sm lg:gap-y-[18px] lg:text-[25px]`}
          >
            <dt>Time remaining :</dt>
            <dd>{timeRemaining(competition.dueAt)}</dd>
          </dl>
        </section>
      </main>
    </div>
  );
}
