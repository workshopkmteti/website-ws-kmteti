import Image from "next/image";
import type { AttendanceSummary } from "@/types/attendance";

type AttendanceCardProps = {
  summary: AttendanceSummary;
};

export default function AttendanceCard({ summary }: AttendanceCardProps) {
  return (
    <section aria-label="Ringkasan presensi" className="relative isolate overflow-hidden rounded-2xl border border-[#5e3786] bg-radial-[ellipse_at_8%_0%] from-[#3626a7] via-[#360568] to-[#1e0339] p-3 @xl:px-6 @xl:py-7 @4xl:min-h-38 @4xl:px-8">
      <div className="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden w-[40%] @4xl:block" aria-hidden="true">
        <div className="absolute top-[26%] -right-8 size-90 rounded-full bg-[#17022c] shadow-[inset_0_14px_30px_#5e3786,0_0_65px_#78589a]" />
        <Image src="/Mascot.svg" alt="" width={649} height={579} className="absolute -top-2 left-0 h-full w-auto" />
        <Image src="/logo_putih.svg" alt="" width={97} height={32} className="absolute right-4 bottom-4 h-auto w-30" />
      </div>
      <ul className="grid gap-3 @sm:grid-cols-3 @xl:gap-4 @4xl:w-[61%] @4xl:gap-5" role="list">
        <StatItem icon="/Book.svg" title="Pelatihan" value={summary.active} subtitle="Aktif" />
        <StatItem icon="/Type-Hadir.svg" title="Kehadiran" value={`${summary.attended}/${summary.attendedTotal}`} subtitle={`${summary.attendedPct}%`} />
        <StatItem icon="/Type-Tidak Hadir.svg" title="Tidak Hadir" value={`${summary.absent}/${summary.absentTotal}`} subtitle={`${summary.absentPct}%`} />
      </ul>
    </section>
  );
}

type StatItemProps = {
  icon: string;
  title: string;
  value: string | number;
  subtitle: string;
};

function StatItem({ icon, title, value, subtitle }: StatItemProps) {
  return (
    <li className="flex min-w-0 items-center gap-2 text-[#c1b2d0] @xl:gap-3 @4xl:first:border-r @4xl:first:border-[#78589a]/25">
      <div className="grid size-10 shrink-0 place-items-center rounded-[5px] bg-[#5e3786] @xl:size-15 @4xl:size-18">
        <Image src={icon} alt="" width={56} height={56} className="size-4/5 object-contain" />
      </div>
      <div className="min-w-0">
        <p className="text-xs leading-tight font-medium @xl:text-base">{title}</p>
        <p className="wrap-break-word text-xl leading-tight font-bold tabular-nums @xl:text-3xl @4xl:text-[2rem]">{value}</p>
        <p className="text-xs leading-tight font-bold text-[#a38cba] @xl:text-sm">{subtitle}</p>
      </div>
    </li>
  );
}
