"use client";

import Link from "next/link";
import {
  createAnnouncementAction,
  createProgramAction,
  createSessionScheduleAction,
  deleteAnnouncementAction,
  deleteProgramAction,
  deleteSessionScheduleAction,
  updateProgramAction,
  updateSessionScheduleAction,
} from "@/actions/admin-content";
import { programLabel } from "@/features/programs/label";
import { ProgramFields, SessionFields, TextAreaField, TextField } from "./components/ContentFields";
import ContentForm from "./components/ContentForm";
import type { AdminContentData } from "./types";

const panelClass = "flex flex-col gap-4 rounded-[10px] border border-white/6 bg-[#110F2E] p-4 sm:p-6";
const headingClass = "font-sans text-lg font-bold text-white";
const mutedClass = "break-words font-mono text-xs text-[#9CA3AF]";
const rowClass = "rounded-[10px] border border-white/10 px-3 py-1";
const summaryClass = "cursor-pointer break-words py-3 font-sans font-semibold text-white";

export default function AdminContentView({ data }: { data: AdminContentData }) {
  const { programs, sessions, announcements } = data;
  const labels = programs.map(programLabel);

  return (
    <section className="flex flex-col gap-6 text-white">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-sans text-2xl font-bold tracking-tight sm:text-3xl">Kelola Konten</h1>
        <Link href="/admin" className="py-2 font-mono text-xs text-[#C4B5FD] hover:text-white">
          Dashboard Admin
        </Link>
      </header>

      <section aria-labelledby="admin-programs" className={panelClass}>
        <h2 id="admin-programs" className={headingClass}>Program</h2>
        {programs.length === 0 && <p className={mutedClass}>Belum ada program.</p>}
        {programs.map((program) => {
          const label = programLabel(program);
          return (
            <details key={program.id} className={rowClass}>
              <summary className={summaryClass}>{label} · {program.is_open ? "Dibuka" : "Ditutup"}</summary>
              <div className="flex flex-col gap-3 pb-3">
                <ContentForm submitLabel="Simpan program" submit={updateProgramAction.bind(null, program.id)}>
                  <ProgramFields program={program} />
                </ContentForm>
                <ContentForm
                  submitLabel="Hapus program"
                  submit={deleteProgramAction.bind(null, program.id)}
                  confirmMessage={`Hapus program ${label}?`}
                />
              </div>
            </details>
          );
        })}
        <ContentForm submitLabel="Tambah program" submit={createProgramAction} resetOnSuccess>
          <ProgramFields />
        </ContentForm>
      </section>

      <section aria-labelledby="admin-session-schedules" className={panelClass}>
        <h2 id="admin-session-schedules" className={headingClass}>Jadwal sesi</h2>
        {sessions.length === 0 && <p className={mutedClass}>Belum ada jadwal sesi.</p>}
        {sessions.map((session) => (
          <details key={`${session.id}:${session.program_title}`} className={rowClass}>
            <summary className={summaryClass}>
              {session.program_title} · Sesi {session.session_number} · {session.title}
            </summary>
            <div className="flex flex-col gap-3 pb-3">
              <ContentForm
                submitLabel="Simpan jadwal sesi"
                submit={updateSessionScheduleAction.bind(null, session.id)}
                disabled={labels.length === 0}
              >
                <SessionFields labels={labels} session={session} />
              </ContentForm>
              <ContentForm
                submitLabel="Hapus jadwal sesi"
                submit={deleteSessionScheduleAction.bind(null, session.id)}
                confirmMessage={`Hapus jadwal sesi ${session.title}?`}
              />
            </div>
          </details>
        ))}
        <ContentForm
          submitLabel="Tambah jadwal sesi"
          submit={createSessionScheduleAction}
          disabled={labels.length === 0}
          resetOnSuccess
        >
          <SessionFields labels={labels} />
        </ContentForm>
      </section>

      <section aria-labelledby="admin-announcements" className={panelClass}>
        <h2 id="admin-announcements" className={headingClass}>Pengumuman</h2>
        {announcements.length === 0 && <p className={mutedClass}>Belum ada pengumuman.</p>}
        {announcements.map((announcement) => (
          <article key={announcement.id} className={`${rowClass} flex flex-col gap-2 py-3`}>
            <h3 className="break-words font-sans font-semibold">{announcement.title}</h3>
            {announcement.body && <p className={`${mutedClass} whitespace-pre-wrap`}>{announcement.body}</p>}
            <ContentForm
              submitLabel="Hapus pengumuman"
              submit={deleteAnnouncementAction.bind(null, announcement.id)}
              confirmMessage={`Hapus pengumuman ${announcement.title}?`}
            />
          </article>
        ))}
        <ContentForm submitLabel="Tambah pengumuman" submit={createAnnouncementAction} resetOnSuccess>
          <TextField label="Judul pengumuman" name="title" required />
          <TextAreaField label="Isi pengumuman" name="body" />
        </ContentForm>
      </section>
    </section>
  );
}
