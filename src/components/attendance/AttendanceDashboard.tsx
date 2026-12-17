import AttendanceCard from "./AttendanceCard";
import TrainingRow from "./TrainingRow";

import type { AttendanceData } from "@/lib/queries/attendance";

export default function AttendanceDashboard({ trainings, summary }: AttendanceData) {
  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-8">
      <AttendanceCard summary={summary} />
      <section aria-label="Presensi per pelatihan" className="min-w-0 rounded-2xl border border-[#5e3786] bg-radial-[ellipse_at_8%_0%] from-[#3626a7] via-[#360568] to-[#1e0339] px-3 py-1 @xl:px-6">
        {trainings.length === 0 ? (
          <p className="px-6 py-10 text-center text-white/70">
            Belum ada pelatihan aktif. Pendaftaran Anda akan muncul di sini setelah pembayaran disetujui.
          </p>
        ) : (
          <ol role="list" className="divide-y divide-[#c1b2d0]/35">
            {trainings.map((training, index) => (
              <TrainingRow key={training.id} training={training} index={index} />
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
