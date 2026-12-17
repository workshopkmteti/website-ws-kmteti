import Link from "next/link";
import type { Announcement } from "@/types/dashboard";
import Image from "next/image";
import DashboardPanel from "./DashboardPanel";
import { lmsSurface } from "./lmsStyles";

const imgArrow = "/Arrow.svg";
const imgIconMegaphone = "/pengumumanicon.svg";
const imgIconCalendar = "/jadwalicon.svg";

type AnnouncementListProps = {
  items: Announcement[];
  showAllHref: string;
  title: string;
  emptyMessage?: string;
  preview?: boolean;
};

function AnnouncementItem({ item }: { item: Announcement }) {
  return (
    <li id={item.id} className={`${lmsSurface} flex min-h-22 items-center gap-2 rounded-[14px] px-2 py-2 @sm:gap-2.5`}>
      <div className="grid size-9 shrink-0 place-items-center rounded-[8px] bg-[#5e3786] @sm:size-[clamp(3rem,15cqw,4.75rem)]" aria-hidden="true">
        <Image src={item.iconSrc} alt="" className="size-[72%] object-contain" width={48} height={48} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-1 gap-y-0.5 @lg:flex-nowrap">
          <strong className="min-w-0 wrap-break-word text-sm leading-tight text-[#ebe6f0] @sm:text-xl">{item.title}</strong>
          <span className="shrink-0 text-[10px] font-bold text-[#a38cba] @sm:text-xs">{item.date}</span>
        </div>
        <p className="mt-1 wrap-break-word text-xs leading-tight text-[#c1b2d0] @sm:text-[13px]">{item.body}</p>
      </div>
      <Link
        href={`/pengumuman#${item.id}`}
        className="grid size-8 shrink-0 place-items-center rounded-lg hover:bg-white/10 @sm:size-9"
        aria-label={`Baca selengkapnya: ${item.title}`}
      >
        <Image src={imgArrow} alt="" className="h-5 w-auto @sm:h-6" width={24} height={24} />
      </Link>
    </li>
  );
}

export default function AnnouncementList({
  items,
  showAllHref,
  title,
  emptyMessage = "Belum ada pengumuman.",
  preview,
}: AnnouncementListProps) {
  return (
    <DashboardPanel headingId="announcement-heading" title={title} showAllHref={showAllHref} preview={preview}>
      {items.length === 0 && <li className="px-2 py-3 text-sm text-[#c1b2d0]">{emptyMessage}</li>}
      {items.map((item) => <AnnouncementItem key={item.id} item={item} />)}
    </DashboardPanel>
  );
}

export { imgIconMegaphone, imgIconCalendar };
