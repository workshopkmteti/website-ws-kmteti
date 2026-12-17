import Link from "next/link";
import { TOTAL_SESSIONS } from "@/features/lms/eligibility";
import type { Training } from "@/types/attendance";
import AttendanceDot from "./AttendanceDot";
import { lmsButton } from "../lmsStyles";

type TrainingRowProps = {
  training: Training;
  index: number;
};

export default function TrainingRow({ training, index }: TrainingRowProps) {
  const present = training.attendance.filter((status) => status === "present").length;
  const absent = training.attendance.filter((status) => status === "absent").length;
  const percentage = Math.round((present / TOTAL_SESSIONS) * 100);
  const percentageColor = absent <= 2 ? "text-[#8ce2b9]" : "text-[#f9868f]";

  return (
    <li className="grid min-w-0 grid-cols-2 items-center gap-x-3 gap-y-3 px-1 py-4 @xl:gap-x-4 @4xl:min-h-24 @4xl:grid-cols-[minmax(0,1.25fr)_minmax(0,.85fr)_1.35fr_.5fr_auto] @4xl:px-2">
      <div className="col-span-2 flex min-w-0 items-center gap-2 @4xl:col-span-1 @4xl:gap-3">
        <span className="shrink-0 text-lg font-bold @xl:text-2xl" aria-hidden="true">{index + 1}.</span>
        <div className="min-w-0">
          <h2 className="wrap-break-word text-lg leading-tight font-bold text-[#ebe6f0] @xl:text-2xl">{training.title}</h2>
          <p className="wrap-break-word text-xs font-medium text-[#c1b2d0] @xl:text-sm">{training.period}</p>
        </div>
      </div>
      <div className="col-span-2 min-w-0 @4xl:col-span-1 @4xl:text-center">
        <p className="text-base leading-tight font-bold text-[#ebe6f0] @xl:text-xl">{training.day}</p>
        <p className="text-xs font-medium text-[#c1b2d0] @xl:text-sm">{training.date}</p>
      </div>
      <ol role="list" aria-label="Status sesi" className="col-span-2 grid grid-cols-6 justify-items-center gap-0.5 @4xl:col-span-1">
        {Array.from({ length: TOTAL_SESSIONS }, (_, index) => (
          <li key={index} className="flex min-w-0 flex-col items-center text-xs font-medium text-[#c1b2d0] @xl:text-sm">
            <span className="mb-1">{index + 1}</span>
            <AttendanceDot status={training.attendance[index]} />
          </li>
        ))}
      </ol>
      <div className="flex flex-col @4xl:items-center">
        <strong className={`text-2xl leading-none tabular-nums @xl:text-3xl ${percentageColor}`}>{percentage}%</strong>
        <span className="text-xs text-[#c1b2d0] @xl:text-sm">{present} dari {TOTAL_SESSIONS}</span>
      </div>
      <Link href="/materials" className={`${lmsButton} min-h-9 justify-self-end text-sm @xl:min-w-26 @xl:text-base`}>Presensi</Link>
    </li>
  );
}
