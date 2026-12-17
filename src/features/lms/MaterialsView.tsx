"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FileText, Video } from "lucide-react";

export interface TrainingMaterial {
  id: string;
  program: string;
  session: number;
  title: string;
  date: string;
  meetUrl: string | null;
  driveUrl: string | null;
  fileSizeLabel: string;
}

type MaterialsViewProps = {
  initialMaterials: TrainingMaterial[];
};

export default function MaterialsView({ initialMaterials: sourceMaterials }: MaterialsViewProps) {
  const programs = useMemo(
    () => ["All", ...new Set(sourceMaterials.map((m) => m.program))],
    [sourceMaterials],
  );
  const [selectedProgram, setSelectedProgram] = useState("All");

  const visibleMaterials = useMemo(() => {
    if (selectedProgram === "All") return sourceMaterials;
    return sourceMaterials.filter((m) => m.program === selectedProgram);
  }, [selectedProgram, sourceMaterials]);

  return (
    <section className="flex flex-col gap-6 text-[#e6edf4]">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-[family-name:var(--font-montserrat)] text-2xl font-bold tracking-wide text-[#e6edf4] uppercase sm:text-3xl">
          Materi &amp; Google Meet
        </h1>

        <select
          aria-label="Filter program"
          value={selectedProgram}
          onChange={(e) => setSelectedProgram(e.target.value)}
          className="h-10 min-w-0 max-w-full cursor-pointer truncate rounded-[14px] border border-[#c6c6c6] bg-gradient-to-b from-[#2a4580] via-[#172b59] to-[#0c1836] px-4 font-[family-name:var(--font-quicksand)] text-xs font-bold text-[#e6edf4] shadow-[0_4px_10px_rgba(0,0,0,0.25)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:max-w-[50%]"
        >
          {programs.map((program) => (
            <option key={program} value={program} className="bg-[#172b59] text-[#e6edf4]">
              {program}
            </option>
          ))}
        </select>
      </header>

      {sourceMaterials.length === 0 && (
        <p className="font-[family-name:var(--font-quicksand)] text-sm font-medium text-[#e6edf4]/75">
          Belum ada materi. Materi muncul setelah pembayaran Anda disetujui dan admin mengunggahnya.
        </p>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <AnimatePresence mode="popLayout" initial={false}>
          {visibleMaterials.map((item, idx) => (
            <motion.article
              key={item.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.22, delay: idx * 0.04 }}
              whileHover={{ y: -2 }}
              className="flex min-w-0 flex-col justify-between gap-5 rounded-[24px] border-2 border-[#c6c6c6]/80 bg-[linear-gradient(142deg,rgba(198,198,198,0.22)_4%,rgba(94,55,134,0.42)_90%)] p-4 shadow-[0_12px_36px_rgba(12,4,28,0.45)] backdrop-blur-md transition-colors hover:border-[#c6c6c6] sm:p-6"
            >
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="max-w-full rounded-[10px] border border-[#c6c6c6]/50 bg-[#26044a]/70 px-3 py-1 font-[family-name:var(--font-quicksand)] text-xs font-bold wrap-anywhere text-[#e6edf4]">
                    {item.program}
                  </span>
                  <span className="font-mono text-xs text-[#e6edf4]/70">
                    Sesi {item.session} · {item.fileSizeLabel}
                  </span>
                </div>
                <h2 className="font-[family-name:var(--font-montserrat)] text-base font-semibold wrap-anywhere text-[#e6edf4] sm:text-lg">
                  {item.title}
                </h2>
                <p className="font-[family-name:var(--font-quicksand)] text-xs font-medium text-[#e6edf4]/75">
                  {item.date}
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                {item.meetUrl && (
                <a
                  href={item.meetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-[#c6c6c6] bg-gradient-to-b from-[#2a4580] via-[#172b59] to-[#0c1836] px-4 py-2 text-center font-[family-name:var(--font-montserrat)] text-xs leading-tight font-semibold tracking-wide text-[#e6edf4] shadow-[0_0_14px_2px_rgba(1,29,62,0.36),inset_1px_2px_3px_rgba(0,0,0,0.25)] transition-all hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98]"
                >
                  <Video className="size-4 shrink-0" aria-hidden="true" />
                  Gabung Google Meet
                </a>
                )}
                {item.driveUrl && (
                <a
                  href={item.driveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[14px] border border-[#c6c6c6]/70 bg-[#12062b]/65 px-4 py-2 text-center font-[family-name:var(--font-montserrat)] text-xs leading-tight font-semibold tracking-wide text-[#e6edf4] transition-all hover:-translate-y-0.5 hover:bg-[#1e0b42] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98]"
                >
                  <FileText className="size-4 shrink-0" aria-hidden="true" />
                  Buka Materi
                </a>
                )}
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}
