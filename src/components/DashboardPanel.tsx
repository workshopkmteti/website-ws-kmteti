import type { ReactNode } from "react";
import Link from "next/link";
import { lmsButton, lmsSurface } from "./lmsStyles";

type DashboardPanelProps = {
  headingId: string;
  title: string;
  showAllHref: string;
  preview?: boolean;
  children: ReactNode;
};

export default function DashboardPanel({ headingId, title, showAllHref, preview, children }: DashboardPanelProps) {
  return (
    <section
      className={`${lmsSurface} @container relative flex min-w-0 flex-col rounded-[14px] ${preview ? "xl:h-108 xl:after:pointer-events-none xl:after:absolute xl:after:inset-x-0 xl:after:bottom-0 xl:after:h-5 xl:after:rounded-b-[inherit] xl:after:bg-linear-to-t xl:after:from-[#1e0339]/75" : ""}`}
      aria-labelledby={headingId}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-3 pb-2 @sm:px-5 @sm:pt-4 @sm:pb-3">
        <h2 id={headingId} className="min-w-0 text-lg leading-tight font-bold text-[#c1b2d0] @sm:text-[clamp(1.15rem,5.5cqw,1.65rem)]">{title}</h2>
        <Link href={showAllHref} className={`${lmsButton} shrink-0 text-xs @sm:text-sm`}>Tampilkan Semua</Link>
      </div>
      <ul
        role="list"
        className={`flex flex-col gap-3 rounded-b-[inherit] px-2.5 pb-4 @sm:px-3.5 ${preview ? "xl:overflow-y-auto xl:overscroll-y-contain" : ""}`}
      >
        {children}
      </ul>
    </section>
  );
}
