import Link from "next/link";
import Image from "next/image";
import type { ScheduleEntry } from "@/types/dashboard";
import DashboardPanel from "./DashboardPanel";
import { lmsSurface } from "./lmsStyles";

const imgArrow = "/Arrow.svg";
const imgIconOnline = "/online-icon.svg";
const imgIconOffline = "/offline-icon.svg";

type ScheduleListProps = {
  entries: ScheduleEntry[];
  showAllHref: string;
  title: string;
  emptyMessage?: string;
  preview?: boolean;
};

function ScheduleItem({ entry }: { entry: ScheduleEntry }) {
  const modeSrc = entry.mode === "Online" ? imgIconOnline : imgIconOffline;

  return (
    <li id={entry.id} className={`${lmsSurface} flex min-h-22 items-center gap-2 rounded-[14px] px-2 py-2 @sm:gap-3 @sm:px-3`}>
      <div className="flex shrink-0 items-center gap-2">
        <div className="grid w-9 place-items-center text-center text-[10px] leading-none font-bold text-[#a38cba] @sm:w-15 @sm:text-sm" aria-label={`${entry.date} ${entry.month} ${entry.dayName}`}>
          <span>{entry.month}</span>
          <strong className="text-[1.65rem] leading-none font-extrabold text-[#ebe6f0] tabular-nums @sm:text-[2.55rem]">{entry.date}</strong>
          <span>{entry.dayName}</span>
        </div>

        <span
          className={`hidden size-3 shrink-0 rounded-full @sm:block ${entry.dotColor === "green" ? "bg-[#c1b2d0]" : "bg-[#78589a]"}`}
          aria-hidden="true"
        />
      </div>

      <div className="flex min-w-0 flex-1 items-center gap-1 @sm:gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1 @lg:flex-row @lg:items-center @lg:gap-2">
          <div className="min-w-0 flex-1">
            <strong className="block wrap-break-word text-sm leading-tight text-[#ebe6f0] @sm:text-[clamp(1rem,4.5cqw,1.45rem)]">{entry.title}</strong>
            <span className="block wrap-break-word text-xs leading-tight font-semibold text-[#a38cba] @sm:text-sm">{entry.trainingName}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#a38cba] @lg:w-24 @lg:shrink-0 @lg:flex-col @lg:items-start @sm:text-sm">
            <span className="font-bold whitespace-nowrap">{entry.timeStart} - {entry.timeEnd}</span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Image src={modeSrc} alt="" className="size-4 object-contain @sm:size-5" width={24} height={24} />
              {entry.mode}
            </span>
          </div>
        </div>

        <Link
          href={`/jadwal#${entry.id}`}
          className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-white/10"
          aria-label={`Detail ${entry.title}`}
        >
          <Image src={imgArrow} alt="" className="h-5 w-auto @sm:h-6" width={24} height={24} />
        </Link>
      </div>
    </li>
  );
}

export default function ScheduleList({
  entries,
  showAllHref,
  title,
  emptyMessage = "Belum ada jadwal mendatang.",
  preview,
}: ScheduleListProps) {
  return (
    <DashboardPanel headingId="schedule-heading" title={title} showAllHref={showAllHref} preview={preview}>
      {entries.length === 0 && <li className="px-2 py-3 text-sm text-[#c1b2d0]">{emptyMessage}</li>}
      {entries.map((entry) => <ScheduleItem key={entry.id} entry={entry} />)}
    </DashboardPanel>
  );
}
