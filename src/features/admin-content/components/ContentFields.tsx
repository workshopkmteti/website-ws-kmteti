import type { ComponentPropsWithoutRef } from "react";
import { TOTAL_SESSIONS } from "@/features/lms/eligibility";
import type { AdminProgram, AdminSessionSchedule } from "../types";

const labelClass = "flex min-w-0 flex-col gap-2 font-mono text-xs text-[#9CA3AF]";
const fieldClass =
  "min-w-0 rounded-[10px] border border-white/10 bg-[#0D0B24] px-3 text-sm text-white focus:border-[#7C3AED] focus:outline-none";
const inputClass = `${fieldClass} h-11`;

export function TextField({ label, ...input }: ComponentPropsWithoutRef<"input"> & { label: string }) {
  return (
    <label className={labelClass}>
      {label}
      <input {...input} className={inputClass} />
    </label>
  );
}

export function TextAreaField({ label, ...textarea }: ComponentPropsWithoutRef<"textarea"> & { label: string }) {
  return (
    <label className={labelClass}>
      {label}
      <textarea {...textarea} rows={3} className={`${fieldClass} py-2`} />
    </label>
  );
}

export function ProgramFields({ program }: { program?: AdminProgram }) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Kategori" name="tag" defaultValue={program?.tag} required />
        <TextField label="Judul program" name="title" defaultValue={program?.title} required />
      </div>
      <TextAreaField label="Deskripsi" name="description" defaultValue={program?.description} />
      <TextField label="Jadwal program" name="schedule" defaultValue={program?.schedule} />
      <TextAreaField label="Prasyarat" name="prerequisites" defaultValue={program?.prerequisites} />
      <TextField label="Tautan grup WhatsApp" name="whatsapp_group_url" type="url" defaultValue={program?.whatsapp_group_url} />
      <label className="flex min-h-11 items-center gap-2 font-mono text-xs text-[#9CA3AF]">
        <input name="is_open" type="checkbox" defaultChecked={program?.is_open ?? true} className="size-4 accent-[#7C3AED]" />
        Pendaftaran dibuka
      </label>
    </>
  );
}

export function SessionFields({ labels, session }: { labels: string[]; session?: AdminSessionSchedule }) {
  const activeLabel = session && labels.includes(session.program_title) ? session.program_title : "";

  return (
    <>
      <label className={labelClass}>
        Program
        <select className={inputClass} name="program_title" defaultValue={activeLabel} required>
          <option value="" disabled>Pilih program</option>
          {labels.map((label) => <option key={label} value={label}>{label}</option>)}
        </select>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          Nomor sesi
          <select className={inputClass} name="session_number" defaultValue={session?.session_number ?? 1}>
            {Array.from({ length: TOTAL_SESSIONS }, (_, index) => (
              <option key={index + 1} value={index + 1}>{index + 1}</option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Mode
          <select className={inputClass} name="mode" defaultValue={session?.mode ?? "Online"}>
            <option value="Online">Online</option>
            <option value="Offline">Offline</option>
          </select>
        </label>
      </div>
      <TextField label="Judul sesi" name="title" defaultValue={session?.title} required />
      <TextField label="Tanggal sesi" name="session_date" type="date" defaultValue={session?.session_date} required />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Jam mulai (WIB)" name="start_time" type="time" step="any" defaultValue={session?.start_time} required />
        <TextField label="Jam selesai (WIB)" name="end_time" type="time" step="any" defaultValue={session?.end_time} required />
      </div>
      <TextField label="Tautan Google Meet" name="meet_url" type="url" defaultValue={session?.meet_url} />
    </>
  );
}
