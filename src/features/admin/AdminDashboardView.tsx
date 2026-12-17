"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import {
  deleteDataByTypeAction,
  markAllPresentAction,
  recordAttendanceAction,
  runManualBackupAction,
  sendRefundAndCertificateAction,
  uploadMaterialAction,
  verifyPaymentAction,
} from "@/actions/admin";
import {
  TOTAL_SESSIONS,
  isCertificateEligible,
  isValidMaterialFileSize,
} from "@/features/lms/eligibility";
import {
  DELETE_TARGET_LABELS,
  isBackupDeleteTarget,
  type AdminBackupLog,
  type BackupDeleteTarget,
  type BackupOperationStatus,
} from "@/features/admin/backup";

export type PaymentStatus = "Menunggu" | "Terkonfirmasi" | "Ditolak";
type AdminTab = "participants" | "attendance" | "refund" | "materials" | "backup";

export interface ParticipantRow {
  id: string;
  name: string;
  email: string;
  program: string;
  paymentStatus: PaymentStatus;
  sessions: boolean[];
  finalProjectSubmitted: boolean;
  proofUrl: string | null;
  rejectionReason: string | null;
  refundNotified: boolean;
}

const BACKUP_STATUS_LABELS: Record<BackupOperationStatus, string> = {
  legacy: "Log lama",
  running: "Sedang diproses",
  succeeded: "Berhasil",
  failed: "Gagal",
};

const backupDateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

type AdminDashboardViewProps = {
  initialParticipants: ParticipantRow[];
  programLabels: string[];
  backupLogs?: AdminBackupLog[] | null;
};

export default function AdminDashboardView({ initialParticipants, programLabels, backupLogs = [] }: AdminDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>("participants");
  const [participants, setParticipants] = useState<ParticipantRow[]>(initialParticipants);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [materialProgram, setMaterialProgram] = useState(programLabels[0] ?? "");
  const [materialSession, setMaterialSession] = useState(1);
  const [refundFiles, setRefundFiles] = useState<Record<string, File | undefined>>({});
  const [materialTitle, setMaterialTitle] = useState("");
  const [meetUrl, setMeetUrl] = useState("");
  const [materialFile, setMaterialFile] = useState<File | null>(null);
  const [materialError, setMaterialError] = useState<string | null>(null);
  const [materialMessage, setMaterialMessage] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BackupDeleteTarget>("attendance_records");
  const [backupPending, setBackupPending] = useState(false);
  const operationKeys = useRef<Partial<Record<BackupDeleteTarget | "all", string>>>({});
  const confirmDialog = useRef<HTMLDialogElement>(null);
  const [logs, setLogs] = useState<string[]>([]);

  const pendingCount = participants.filter((p) => p.paymentStatus === "Menunggu").length;
  const eligibleCount = participants.filter((p) =>
    isCertificateEligible(p.finalProjectSubmitted, p.sessions.filter((s) => !s).length),
  ).length;

  const appendLog = (entry: string) => {
    setLogs((prev) => [entry, ...prev]);
  };

  const updatePaymentStatus = async (id: string, status: PaymentStatus, reason?: string) => {
    const apiStatus = status === "Terkonfirmasi" ? "approved" : "rejected";
    const res = await verifyPaymentAction(id, apiStatus, reason);
    if (!res.ok) {
      appendLog(`Gagal mengubah status ${id}: ${res.error ?? "error"}`);
      return;
    }
    setParticipants((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, paymentStatus: status, rejectionReason: status === "Ditolak" ? (reason ?? null) : null }
          : p,
      ),
    );
    const emailStatus = res.data?.emailStatus ?? "skipped";
    appendLog(`${id} → ${status} (email: ${emailStatus})`);
  };

  const submitRejection = async (id: string) => {
    if (!rejectionReason.trim()) {
      appendLog("Alasan penolakan wajib diisi.");
      return;
    }
    await updatePaymentStatus(id, "Ditolak", rejectionReason.trim());
    setRejectingId(null);
    setRejectionReason("");
  };

  const markAllPresent = async (id: string) => {
    const res = await markAllPresentAction(id);
    if (!res.ok) {
      appendLog(`Gagal menandai hadir semua ${id}: ${res.error ?? "error"}`);
      return;
    }
    setParticipants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, sessions: p.sessions.map(() => true) } : p)),
    );
  };

  const sendRefund = async (id: string) => {
    const proof = refundFiles[id];
    if (!proof) {
      appendLog("Pilih bukti pengembalian terlebih dahulu.");
      return;
    }
    const formData = new FormData();
    formData.append("registrationId", id);
    formData.append("proof", proof);
    const res = await sendRefundAndCertificateAction(formData);
    if (!res.ok) {
      appendLog(`Gagal kirim refund ${id}: ${res.error ?? "error"}`);
      return;
    }
    setParticipants((prev) => prev.map((p) => (p.id === id ? { ...p, refundNotified: true } : p)));
    appendLog(`Refund dan notifikasi sertifikat terkirim: ${id}`);
  };

  const toggleSession = async (id: string, sessionIndex: number) => {
    const target = participants.find((p) => p.id === id);
    if (!target) return;
    const nextPresent = !target.sessions[sessionIndex];

    const res = await recordAttendanceAction(id, sessionIndex + 1, nextPresent);
    if (!res.ok) {
      appendLog(`Gagal update absensi ${id}: ${res.error ?? "error"}`);
      return;
    }

    setParticipants((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              sessions: p.sessions.map((present, i) => (i === sessionIndex ? nextPresent : present)),
            }
          : p,
      ),
    );
  };

  const handleMaterialFileChange = (file: File | undefined) => {
    if (!file) return;
    if (!isValidMaterialFileSize(file.size)) {
      setMaterialError("Maksimal 20 MB.");
      setMaterialMessage(null);
      setMaterialFile(null);
      return;
    }
    setMaterialError(null);
    setMaterialFile(file);
    setMaterialMessage(`${file.name} siap diunggah.`);
  };

  const handleMaterialSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append("title", materialTitle.trim());
    formData.append("meetUrl", meetUrl.trim());
    formData.append("programTitle", materialProgram);
    formData.append("sessionNumber", String(materialSession));
    if (materialFile) formData.append("file", materialFile);
    const res = await uploadMaterialAction(formData);
    if (!res.ok) {
      setMaterialError(res.error ?? "Gagal menyimpan materi.");
      return;
    }

    setMaterialError(null);
    setMaterialMessage(`"${materialTitle.trim()}" tersimpan.`);
    appendLog(`Materi: ${materialTitle.trim()}`);
    setMaterialTitle("");
    setMeetUrl("");
    setMaterialFile(null);
  };

  const runBackupOperation = async (target: BackupDeleteTarget | "all") => {
    if (backupPending) return;

    const key = operationKeys.current[target] ??= crypto.randomUUID();
    const isBackup = target === "all";
    const failure = isBackup ? "Backup gagal" : "Hapus gagal";
    setBackupPending(true);
    try {
      const result = isBackup
        ? await runManualBackupAction(key)
        : await deleteDataByTypeAction(target, key);
      if (result.ok) {
        delete operationKeys.current[target];
        appendLog(isBackup
          ? "Backup ke Google Sheets & Drive berhasil."
          : `Data berhasil dihapus: ${DELETE_TARGET_LABELS[target]}.`);
      } else {
        appendLog(result.error ?? failure);
      }
    } catch {
      appendLog(`${failure}. Coba lagi.`);
    } finally {
      if (!isBackup) confirmDialog.current?.close();
      setBackupPending(false);
    }
  };

  return (
    <section className="flex flex-col gap-6 text-white">
      <header className="flex flex-col gap-4">
        <h1 className="font-sans text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Dashboard Admin
        </h1>
        <Link
          href="/admin/content"
          className="inline-flex min-h-11 w-fit items-center rounded-[10px] bg-[#7C3AED] px-5 font-mono text-xs font-bold text-white hover:bg-[#6B21A8]"
        >
          Kelola Konten
        </Link>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-[10px] border border-white/6 bg-[#110F2E] px-4 py-3">
            <p className="font-sans text-xl font-bold text-white sm:text-2xl">{participants.length}</p>
            <p className="font-mono text-[11px] text-[#9CA3AF]">Peserta</p>
          </div>
          <div className="rounded-[10px] border border-white/6 bg-[#110F2E] px-4 py-3">
            <p className="font-sans text-xl font-bold text-[#FACC15] sm:text-2xl">{pendingCount}</p>
            <p className="font-mono text-[11px] text-[#9CA3AF]">Menunggu</p>
          </div>
          <div className="rounded-[10px] border border-white/6 bg-[#110F2E] px-4 py-3">
            <p className="font-sans text-xl font-bold text-[#10b981] sm:text-2xl">{eligibleCount}</p>
            <p className="font-mono text-[11px] text-[#9CA3AF]">Layak Sertifikat</p>
          </div>
        </div>
      </header>

      <div role="tablist" aria-label="Menu Admin" className="flex flex-wrap gap-2">
        {(
          [
            { id: "participants", label: "Peserta & Pembayaran" },
            { id: "attendance", label: "Absensi (6 Sesi)" },
            { id: "refund", label: "Refund & Sertifikat" },
            { id: "materials", label: "Materi & Meet" },
            { id: "backup", label: "Backup & Hapus" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`cursor-pointer rounded-[10px] px-4 py-2 font-mono text-xs font-semibold transition-all active:scale-[0.98] ${
              activeTab === tab.id
                ? "bg-[#7C3AED] text-white"
                : "border border-white/6 bg-[#110F2E] text-[#9CA3AF] hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "participants" && (
        <div className="overflow-x-auto rounded-[10px] border border-white/6 bg-[#110F2E] p-5">
          <table className="w-full min-w-[600px] text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[#9CA3AF]">
                <th className="py-3 pr-4">Peserta</th>
                <th className="py-3 pr-4">Program</th>
                <th className="py-3 pr-4">Bukti</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {participants.map((p) => (
                <tr key={p.id} className="border-b border-white/6">
                  <td className="py-3 pr-4">
                    <div className="font-sans text-sm font-semibold text-white">{p.name}</div>
                    <div className="text-[#9CA3AF]">{p.email}</div>
                  </td>
                  <td className="py-3 pr-4 text-[#C4B5FD]">{p.program}</td>
                  <td className="py-3 pr-4">
                    {p.proofUrl ? (
                      <a
                        href={p.proofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#C4B5FD] underline"
                      >
                        Lihat bukti
                      </a>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    {p.paymentStatus}
                    {p.rejectionReason && (
                      <div className="text-rose-300">Alasan: {p.rejectionReason}</div>
                    )}
                  </td>
                  <td className="flex flex-wrap gap-2 py-3">
                    <button
                      type="button"
                      onClick={() => updatePaymentStatus(p.id, "Terkonfirmasi")}
                      className="cursor-pointer rounded-lg border border-[#10b981]/40 bg-[#10b981]/15 px-3 py-1.5 text-[#10b981] transition-all hover:bg-[#10b981]/25 active:scale-[0.98]"
                    >
                      Setujui
                    </button>
                    <button
                      type="button"
                      onClick={() => setRejectingId(p.id)}
                      className="cursor-pointer rounded-lg border border-rose-400/30 bg-rose-500/15 px-3 py-1.5 text-rose-300 transition-all hover:bg-rose-500/25 active:scale-[0.98]"
                    >
                      Tolak
                    </button>
                    {rejectingId === p.id && (
                      <div className="flex w-full flex-col gap-2">
                        <textarea
                          aria-label={`Alasan penolakan ${p.name}`}
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          className="rounded-lg border border-white/10 bg-[#0D0B24] p-2 text-white"
                        />
                        <button
                          type="button"
                          onClick={() => submitRejection(p.id)}
                          className="w-fit cursor-pointer rounded-lg border border-rose-400/30 bg-rose-500/20 px-3 py-1.5 text-rose-200"
                        >
                          Kirim Penolakan
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "attendance" && (
        <div className="overflow-x-auto rounded-[10px] border border-white/6 bg-[#110F2E] p-5">
          <table className="w-full min-w-[640px] text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[#9CA3AF]">
                <th className="py-3 pr-4">Peserta</th>
                {Array.from({ length: TOTAL_SESSIONS }, (_, i) => (
                  <th key={i} className="py-3 px-2 text-center">
                    S{i + 1}
                  </th>
                ))}
                <th className="py-3 pl-4">Sertifikat</th>
                <th className="py-3 pl-4">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {participants.map((p) => {
                const absences = p.sessions.filter((present) => !present).length;
                const eligible = isCertificateEligible(p.finalProjectSubmitted, absences);
                return (
                  <tr key={p.id} className="border-b border-white/6">
                    <td className="py-3 pr-4 font-sans text-sm font-semibold text-white">
                      {p.name}
                    </td>
                    {p.sessions.map((present, idx) => (
                      <td key={idx} className="py-3 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => toggleSession(p.id, idx)}
                          aria-label={`Toggle sesi ${idx + 1} ${p.name}`}
                          className={`h-7 w-7 cursor-pointer rounded-md border font-bold transition-all active:scale-95 ${
                            present
                              ? "border-[#10b981]/40 bg-[#10b981]/20 text-[#10b981]"
                              : "border-rose-400/30 bg-rose-500/15 text-rose-300"
                          }`}
                        >
                          {present ? "✓" : "✗"}
                        </button>
                      </td>
                    ))}
                    <td className="py-3 pl-4">
                      {eligible ? "Layak" : `Absen ${absences}/6`}
                    </td>
                    <td className="py-3 pl-4">
                      <button
                        type="button"
                        onClick={() => markAllPresent(p.id)}
                        className="cursor-pointer rounded-lg border border-[#10b981]/40 bg-[#10b981]/15 px-3 py-1.5 text-[#10b981]"
                      >
                        Hadir semua
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "refund" && (
        <div className="flex flex-col gap-3 rounded-[10px] border border-white/6 bg-[#110F2E] p-5">
          {participants
            .filter((p) =>
              isCertificateEligible(p.finalProjectSubmitted, p.sessions.filter((present) => !present).length),
            )
            .map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-3 border-b border-white/6 py-3 font-mono text-xs">
                <span className="min-w-40 font-sans text-sm font-semibold text-white">{p.name}</span>
                <span className="text-[#C4B5FD]">{p.program}</span>
                {p.refundNotified ? (
                  <span className="text-[#10b981]">Terkirim</span>
                ) : (
                  <>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      aria-label={`Bukti pengembalian ${p.name}`}
                      onChange={(e) => setRefundFiles((prev) => ({ ...prev, [p.id]: e.target.files?.[0] }))}
                      className="text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => sendRefund(p.id)}
                      className="cursor-pointer rounded-lg bg-[#7C3AED] px-3 py-1.5 font-bold text-white"
                    >
                      Kirim Refund &amp; Sertifikat
                    </button>
                  </>
                )}
              </div>
            ))}
        </div>
      )}

      {activeTab === "materials" && (
        <form
          onSubmit={handleMaterialSubmit}
          className="flex max-w-xl flex-col gap-4 rounded-[10px] border border-white/6 bg-[#110F2E] p-6"
        >
          <label className="flex flex-col gap-2 font-mono text-xs text-[#9CA3AF]">
            Program
            <select
              value={materialProgram}
              onChange={(e) => setMaterialProgram(e.target.value)}
              className="h-11 rounded-[10px] border border-white/10 bg-[#0D0B24] px-3 text-sm text-white"
            >
              {programLabels.map((label) => (
                <option key={label} value={label}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-2 font-mono text-xs text-[#9CA3AF]">
            Sesi
            <select
              value={materialSession}
              onChange={(e) => setMaterialSession(Number(e.target.value))}
              className="h-11 rounded-[10px] border border-white/10 bg-[#0D0B24] px-3 text-sm text-white"
            >
              {Array.from({ length: TOTAL_SESSIONS }, (_, i) => (
                <option key={i} value={i + 1}>
                  Sesi {i + 1}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-2 font-mono text-xs text-[#9CA3AF]">
            Judul Materi
            <input
              type="text"
              value={materialTitle}
              onChange={(e) => setMaterialTitle(e.target.value)}
              placeholder="Sesi 3 - Spatial Filtering"
              className="h-11 rounded-[10px] border border-white/10 bg-[#0D0B24] px-4 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-2 font-mono text-xs text-[#9CA3AF]">
            Link Google Meet
            <input
              type="url"
              value={meetUrl}
              onChange={(e) => setMeetUrl(e.target.value)}
              placeholder="https://meet.google.com/xxx-xxxx-xxx"
              className="h-11 rounded-[10px] border border-white/10 bg-[#0D0B24] px-4 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-2 font-mono text-xs text-[#9CA3AF]">
            File Materi (maks 20 MB)
            <input
              type="file"
              aria-label="File Materi"
              onChange={(e) => handleMaterialFileChange(e.target.files?.[0])}
              className="rounded-[10px] border border-white/10 bg-[#0D0B24] p-3 text-xs text-white"
            />
          </label>
          {materialError && (
            <p role="alert" className="font-mono text-xs text-rose-300">
              {materialError}
            </p>
          )}
          {materialMessage && (
            <p className="font-mono text-xs text-[#10b981]">{materialMessage}</p>
          )}
          <button
            type="submit"
            className="h-11 cursor-pointer rounded-[10px] bg-[#7C3AED] px-5 font-mono text-xs font-bold text-white transition-all hover:bg-[#6B21A8] active:scale-[0.98]"
          >
            Simpan Materi
          </button>
        </form>
      )}

      {activeTab === "backup" && (
        <div aria-busy={backupPending} className="flex flex-col gap-5 rounded-[10px] border border-white/6 bg-[#110F2E] p-6">
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={backupPending}
              onClick={() => runBackupOperation("all")}
              className="h-11 cursor-pointer rounded-[10px] bg-[#7C3AED] px-5 font-mono text-xs font-bold text-white transition-all hover:bg-[#6B21A8] active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
            >
              Backup Manual
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Pilih data yang dihapus"
                disabled={backupPending}
                value={deleteTarget}
                onChange={(event) => {
                  const value = event.target.value;
                  if (isBackupDeleteTarget(value)) setDeleteTarget(value);
                }}
                className="h-11 max-w-full rounded-[10px] border border-white/10 bg-[#0D0B24] px-3 font-mono text-xs text-white"
              >
                {Object.entries(DELETE_TARGET_LABELS).map(([target, label]) => (
                  <option key={target} value={target}>{label}</option>
                ))}
              </select>
              <button
                type="button"
                aria-haspopup="dialog"
                disabled={backupPending}
                onClick={() => confirmDialog.current?.showModal()}
                className="h-11 cursor-pointer rounded-[10px] border border-rose-400/30 bg-rose-500/15 px-5 font-mono text-xs font-bold text-rose-300 transition-all hover:bg-rose-500/25 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
              >
                Hapus Data
              </button>
            </div>
          </div>

          {logs.length > 0 && (
            <ul aria-live="polite" className="flex flex-col gap-2 font-mono text-xs text-[#9CA3AF]">
              {logs.map((entry, idx) => (
                <li key={idx} className="rounded-lg border border-white/6 bg-[#0D0B24] px-4 py-2">
                  {entry}
                </li>
              ))}
            </ul>
          )}

          {backupLogs && backupLogs.length > 0 ? (
            <ul aria-label="Riwayat Backup & Hapus" className="flex flex-col gap-2 font-mono text-xs text-[#9CA3AF]">
              {backupLogs.map((entry) => (
                <li key={entry.id} className="flex flex-wrap gap-x-3 gap-y-1 rounded-lg border border-white/6 bg-[#0D0B24] px-4 py-2">
                  <time dateTime={entry.createdAt}>{backupDateFormat.format(new Date(entry.createdAt))}</time>
                  <span>{entry.action === "backup" ? "Backup" : "Hapus"}</span>
                  <span>{isBackupDeleteTarget(entry.target) ? DELETE_TARGET_LABELS[entry.target] : "Semua data"}</span>
                  <span>{BACKUP_STATUS_LABELS[entry.status]}</span>
                  {entry.spreadsheetUrl && (
                    <a href={entry.spreadsheetUrl} target="_blank" rel="noreferrer" className="text-white underline">
                      Buka spreadsheet
                    </a>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="font-mono text-xs text-[#9CA3AF]">
              {backupLogs ? "Belum ada riwayat backup atau hapus data." : "Riwayat backup dan hapus data gagal dimuat."}
            </p>
          )}

          <dialog
            ref={confirmDialog}
            aria-labelledby="confirm-delete-title"
            aria-describedby="confirm-delete-description"
            onCancel={(event) => {
              if (backupPending) event.preventDefault();
            }}
            className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md bg-transparent p-0 backdrop:bg-black/70"
          >
            <div className="flex w-full flex-col gap-4 rounded-[10px] border border-white/10 bg-[#110F2E] p-6">
              <h2 id="confirm-delete-title" className="font-sans text-lg font-bold text-white">
                Konfirmasi Hapus
              </h2>
              <p id="confirm-delete-description" className="font-mono text-xs text-[#9CA3AF]">
                Hapus {DELETE_TARGET_LABELS[deleteTarget]}?
                {deleteTarget === "registrations" && " Data absensi dan final project terkait juga akan dihapus."}
              </p>
              <div className="flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  disabled={backupPending}
                  onClick={() => confirmDialog.current?.close()}
                  className="h-10 cursor-pointer rounded-[10px] border border-white/10 px-4 font-mono text-xs text-white"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={backupPending}
                  onClick={() => runBackupOperation(deleteTarget)}
                  className="h-10 cursor-pointer rounded-[10px] border border-rose-400/30 bg-rose-500/20 px-4 font-mono text-xs font-bold text-rose-200 hover:bg-rose-500/30 disabled:cursor-wait disabled:opacity-60"
                >
                  Konfirmasi Hapus
                </button>
              </div>
            </div>
          </dialog>
        </div>
      )}
    </section>
  );
}
