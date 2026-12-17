"use client";

import { useEffect, useRef, useState } from "react";
import type { PublicProgram } from "@/features/programs/public";
import DetailPelatihan from "./TampilanProgram";

const CARD_WIDTH = 300;
const CARD_GAP = 24;
const CARD_STEP = CARD_WIDTH + CARD_GAP;
const TRACK_PADDING = 24;
const MIN_SCALE = 0.88;
const MAX_SCALE = 1.12;
const FALLOFF_PX = 220;
const MIN_MARQUEE_PROGRAMS = 3;

function ProgramCard({
  program,
  cardRef,
  onOpenDetails,
}: {
  program: PublicProgram;
  cardRef?: (el: HTMLDivElement | null) => void;
  onOpenDetails: () => void;
}) {
  return (
    <div
      ref={cardRef}
      className="flex h-90 w-75 shrink-0 flex-col items-center justify-center gap-6 rounded-2xl bg-gradient-to-b from-[#360568] via-[#2a0451] to-[#1e0339] px-8 py-8 shadow-[0_0_32px_10px_rgba(94,55,134,0.2)] will-change-transform"
    >
      <div className="size-35 rounded-xl bg-[#5e3786]" />
      <div className="flex flex-col items-center gap-1.5 text-center">
        <p className="font-mono text-xs tracking-[0.02em] text-[#c1b2d0]">{program.tag}</p>
        <p className="font-mono text-lg font-bold tracking-[0.02em] text-[#ebe6f0]">
          {program.title}
        </p>
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] tracking-[0.02em] ${
            program.isOpen
              ? "bg-[#37CD85]/20 text-[#7ef2b8]"
              : "bg-white/10 text-[#c1b2d0]"
          }`}
        >
          {program.isOpen ? "Dibuka" : "Ditutup"}
        </span>
      </div>
      <button
        type="button"
        onClick={onOpenDetails}
        className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#ebe6f0] bg-[#1e0339] px-5 font-mono text-xs tracking-[0.02em] text-[#ebe6f0] transition-transform hover:scale-105"
      >
        Selengkapnya
        <svg className="size-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path
            d="M3.5 8h9m0 0L9 4.5M12.5 8 9 11.5"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}

interface OnGoingProps {
  programs: PublicProgram[];
}

export default function OnGoing({ programs }: OnGoingProps) {
  const useMarquee = programs.length >= MIN_MARQUEE_PROGRAMS;
  const track = useMarquee
    ? [...programs, ...programs, ...programs, ...programs]
    : programs;
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<(HTMLDivElement | null)[]>([]);
  const [selectedProgram, setSelectedProgram] = useState<PublicProgram | null>(null);

  useEffect(() => {
    if (!useMarquee) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const setLength = programs.length * CARD_STEP;
    const pxPerSecond = Math.max(40, CARD_STEP * (programs.length / 25));

    let frameId: number;
    let offset = 0;
    let lastTime: number | null = null;
    let paused = false;

    const viewport = viewportRef.current;
    const onEnter = () => {
      paused = true;
    };
    const onLeave = () => {
      paused = false;
    };
    viewport?.addEventListener("mouseenter", onEnter);
    viewport?.addEventListener("mouseleave", onLeave);

    const tick = (time: number) => {
      if (lastTime === null) lastTime = time;
      const dt = (time - lastTime) / 1000;
      lastTime = time;

      if (!paused && !prefersReducedMotion) {
        offset = (offset + pxPerSecond * dt) % setLength;
      }

      const trackEl = trackRef.current;
      const viewportEl = viewportRef.current;
      if (trackEl) {
        trackEl.style.transform = `translateX(${-offset}px)`;
      }

      if (viewportEl) {
        const viewportCenter = TRACK_PADDING + viewportEl.clientWidth / 2 - CARD_WIDTH / 2;

        cardsRef.current.forEach((card, i) => {
          if (!card) return;
          const cardLeft = TRACK_PADDING + i * CARD_STEP - offset;
          const distance = Math.abs(cardLeft - viewportCenter);
          const proximity = Math.max(0, 1 - distance / FALLOFF_PX);
          const scale = MIN_SCALE + (MAX_SCALE - MIN_SCALE) * proximity;
          card.style.transform = `scale(${scale})`;
          card.style.zIndex = String(Math.round(proximity * 10));
        });
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frameId);
      viewport?.removeEventListener("mouseenter", onEnter);
      viewport?.removeEventListener("mouseleave", onLeave);
    };
  }, [programs.length, useMarquee]);

  return (
    <section id="programs" className="flex flex-col items-center gap-12 py-20">
      <h2 className="font-sans text-3xl font-semibold text-[#ebe9f6] sm:text-5xl">ON GOING</h2>

      {programs.length === 0 ? (
        <div className="mx-6 flex w-full max-w-xl flex-col items-center gap-2 rounded-2xl border border-[#5e3786]/40 bg-gradient-to-b from-[#360568]/80 via-[#2a0451]/80 to-[#1e0339]/90 px-8 py-12 text-center shadow-[0_0_32px_10px_rgba(94,55,134,0.15)]">
          <p className="font-mono text-base font-semibold text-[#ebe6f0]">
            Belum ada program pelatihan yang tersedia saat ini.
          </p>
          <p className="font-sans text-sm text-[#c1b2d0]">
            Pantau terus halaman ini untuk informasi pembukaan pendaftaran berikutnya.
          </p>
        </div>
      ) : useMarquee ? (
        <div ref={viewportRef} className="w-full overflow-x-hidden overflow-y-visible py-6">
          <div ref={trackRef} className="flex w-max gap-6 px-6">
            {track.map((program, i) => (
              <ProgramCard
                key={`${program.id}-${i}`}
                program={program}
                onOpenDetails={() => setSelectedProgram(program)}
                cardRef={(el) => {
                  cardsRef.current[i] = el;
                }}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="flex w-full flex-wrap items-center justify-center gap-6 px-6 py-6">
          {programs.map((program) => (
            <ProgramCard
              key={program.id}
              program={program}
              onOpenDetails={() => setSelectedProgram(program)}
            />
          ))}
        </div>
      )}

      {/* Program Detail Modal */}
      <DetailPelatihan
        key={selectedProgram?.id}
        program={selectedProgram}
        onClose={() => setSelectedProgram(null)}
      />
    </section>
  );
}
