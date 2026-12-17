"use client";

import Link from "next/link";
import { useEffect } from "react";
import { programStatusLabel, type PublicProgram } from "@/features/programs/public";
import Logo from "./Logo";

interface DetailPelatihanProps {
  program: PublicProgram | null;
  onClose: () => void;
}

export default function DetailPelatihan({ program, onClose }: DetailPelatihanProps) {
  useEffect(() => {
    if (!program) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [program, onClose]);

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!program) return null;

  const statusLabel = programStatusLabel(program.isOpen);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-55 flex items-center justify-center bg-[#130125]/90 p-4 backdrop-blur-md transition-all duration-300"
      onClick={handleBackdropClick}
    >
      <div className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-y-auto rounded-[32px] border border-[#5e3786]/30 bg-[#1e0339] shadow-[0_0_64px_15px_rgba(94,55,134,0.4)] animate-in fade-in-0 zoom-in-95 duration-200 md:h-[650px] md:flex-row md:overflow-hidden">
        {/* Left Section */}
        <div className="flex w-full flex-col justify-between border-b border-white/10 p-6 md:w-1/2 md:border-r md:border-b-0 md:p-10">
          <div className="flex flex-1 flex-col">
            <p className="mb-1 text-center font-mono text-xs tracking-[0.04em] text-[#c1b2d0]">
              {program.tag}
            </p>
            <h3
              id="modal-title"
              className="mb-6 text-center font-sans text-2xl font-extrabold tracking-wider text-[#ebe6f0] uppercase md:text-3xl"
            >
              {program.title}
            </h3>

            {/* Description Card */}
            <div className="min-h-[150px] max-h-[250px] flex-1 overflow-y-auto rounded-[20px] border border-white/60 bg-white/5 p-5 md:max-h-[300px] md:p-6">
              <p className="font-sans text-xs leading-relaxed text-[#ebe6f0]/90 md:text-sm">
                {program.description || "Deskripsi program belum tersedia."}
              </p>
            </div>
          </div>

          {/* Status & Register Action */}
          <div className="mt-6 flex flex-col items-center gap-4">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 font-mono text-xs tracking-[0.02em] ${
                program.isOpen
                  ? "border-[#37CD85]/40 bg-[#37CD85]/15 text-[#7ef2b8]"
                  : "border-white/20 bg-white/10 text-[#c1b2d0]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`size-2 rounded-full ${
                  program.isOpen ? "bg-[#37CD85]" : "bg-[#c1b2d0]/60"
                }`}
              />
              {statusLabel}
            </span>

            {program.isOpen ? (
              <Link
                href="/course/register"
                onClick={onClose}
                className="flex h-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-gradient-to-r from-[#2a0451] via-[#5e3786] to-[#2a0451] px-10 font-mono text-sm tracking-[0.02em] text-[#ebe6f0] shadow-[0_4px_20px_0_rgba(94,55,134,0.4)] transition-all hover:scale-105 hover:border-white"
              >
                Daftar
              </Link>
            ) : (
              <button
                type="button"
                disabled
                className="flex h-11 cursor-not-allowed items-center justify-center rounded-full border border-white/15 bg-white/10 px-10 font-mono text-sm tracking-[0.02em] text-[#c1b2d0]/70"
              >
                Pendaftaran Ditutup
              </button>
            )}
          </div>
        </div>

        {/* Right Section */}
        <div className="flex w-full flex-col justify-between bg-[#130125]/30 p-6 md:w-1/2 md:p-10">
          {/* Header inside modal */}
          <div className="mb-8 flex items-center justify-between">
            <Logo className="h-6 w-auto md:h-8" wordmarkColor="#FFFFFF" wedgeColor="#5e3786" />

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="flex size-8 cursor-pointer items-center justify-center rounded-lg bg-white/20 text-white transition-colors hover:bg-white/35"
            >
              <span className="font-sans text-xs font-bold">✕</span>
            </button>
          </div>

          {/* Program Details Rows */}
          <div className="my-auto flex flex-col gap-6">
            {/* Row 1: Status */}
            <div className="flex items-center gap-4">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-[#5e3786]/20 bg-white/10 shadow-[0_0_12px_rgba(94,55,134,0.25)]">
                <svg className="size-5 text-[#c1b2d0]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="flex min-h-12 flex-1 items-center rounded-xl border border-white/20 bg-white/5 px-5 py-2.5">
                <span className="font-sans text-xs text-[#ebe6f0] md:text-sm">
                  Status: {statusLabel}
                </span>
              </div>
            </div>

            {/* Row 2: Schedule */}
            <div className="flex items-center gap-4">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-[#5e3786]/20 bg-white/10 shadow-[0_0_12px_rgba(94,55,134,0.25)]">
                <svg className="size-5 text-[#c1b2d0]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div className="flex min-h-12 flex-1 items-center rounded-xl border border-white/20 bg-white/5 px-5 py-2.5">
                <span className="font-sans text-xs text-[#ebe6f0] md:text-sm">
                  {program.schedule || "Jadwal belum ditentukan"}
                </span>
              </div>
            </div>

            {/* Row 3: Prerequisites */}
            <div className="flex items-center gap-4">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-[#5e3786]/20 bg-white/10 shadow-[0_0_12px_rgba(94,55,134,0.25)]">
                <svg className="size-5 text-[#c1b2d0]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <div className="flex min-h-12 flex-1 items-center rounded-xl border border-white/20 bg-white/5 px-5 py-2.5">
                <span className="font-sans text-xs text-[#ebe6f0] md:text-sm">
                  Prasyarat: {program.prerequisites || "Tidak ada prasyarat khusus"}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom: Program Reference & Registration Note */}
          <div className="mt-8 flex flex-col gap-2">
            <span className="font-sans text-sm font-semibold tracking-wide text-[#ebe6f0]">
              Informasi Pendaftaran
            </span>
            <div className="flex flex-col gap-1 rounded-xl border border-white/20 bg-[#1e0339] px-5 py-3 text-xs text-[#ebe6f0]">
              <span className="font-mono text-xs text-[#ebe6f0]">{program.label}</span>
              <span className="font-sans text-xs text-[#c1b2d0]">
                Link grup WhatsApp dikirim melalui email setelah pendaftaran dikonfirmasi.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
