import type { StatCard } from "@/types/dashboard";
import Image from "next/image";
import { lmsSurface } from "./lmsStyles";
type StatCardGridProps = {
  cards: StatCard[];
};

export default function StatCardGrid({ cards }: StatCardGridProps) {
  return (
    <ul className="grid grid-cols-2 gap-2 @lg:gap-4 @4xl:grid-cols-4 @4xl:gap-5" role="list" aria-label="Statistik pelatihan">
      {cards.map(({ iconSrc, label, value, sub }) => (
        <li key={label} className={`${lmsSurface} flex min-w-0 flex-col gap-2 rounded-[14px] p-2.5 @lg:min-h-28 @lg:flex-row @lg:items-center @lg:gap-3 @lg:px-3 @4xl:gap-4`}>
          <div className="grid size-10 shrink-0 place-items-center rounded-[5px] bg-[#5e3786] @lg:size-16 @5xl:size-19" aria-hidden="true">
            <Image src={iconSrc} alt="" className="size-7 object-contain @lg:size-12 @5xl:size-14" width={56} height={56} />
          </div>
          <div className="min-w-0 text-[#c1b2d0]">
            <span className="block text-xs leading-tight font-medium @lg:text-sm @5xl:text-[15px]">{label}</span>
            <strong className="block wrap-break-word text-2xl leading-tight tabular-nums @lg:text-3xl @5xl:text-[2.1rem]">{value}</strong>
            <span className="block text-xs leading-tight font-bold text-[#a38cba] @lg:text-sm @5xl:text-base">{sub}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
