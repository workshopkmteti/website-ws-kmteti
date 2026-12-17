import { isValidMeetUrl, TOTAL_SESSIONS } from "@/features/lms/eligibility";
import type { AdminAnnouncement, AdminProgram, AdminSessionSchedule } from "./types";

type Parsed<T> = { data: T } | { error: string };

function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export function parseProgram(formData: FormData): Parsed<Omit<AdminProgram, "id"> & { slug: string }> {
  const tag = readText(formData, "tag");
  const title = readText(formData, "title");
  const slug = title.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const whatsapp_group_url = readText(formData, "whatsapp_group_url");

  if (!tag || !slug) return { error: "Isi kategori dan judul program yang valid." };
  if (whatsapp_group_url && !/^https:\/\/chat\.whatsapp\.com\/[a-z0-9]+\/?(?:\?[^\s#]*)?$/i.test(whatsapp_group_url)) {
    return { error: "Gunakan tautan undangan https://chat.whatsapp.com/ yang valid." };
  }

  return {
    data: {
      tag,
      title,
      slug,
      description: readText(formData, "description"),
      schedule: readText(formData, "schedule"),
      prerequisites: readText(formData, "prerequisites"),
      whatsapp_group_url,
      is_open: formData.get("is_open") === "on",
    },
  };
}

function isValidDate(date: string): boolean {
  const timestamp = Date.parse(`${date}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(date)
    && !date.startsWith("0000-")
    && Number.isFinite(timestamp)
    && new Date(timestamp).toISOString().slice(0, 10) === date;
}

function timeInSeconds(time: string): number {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?$/.test(time)) return NaN;
  const [hours, minutes, seconds = 0] = time.split(":").map(Number);
  return hours * 3600 + minutes * 60 + seconds;
}

export function parseSessionSchedule(formData: FormData): Parsed<Omit<AdminSessionSchedule, "id">> {
  const program_title = readText(formData, "program_title");
  const rawNumber = readText(formData, "session_number");
  const session_number = Number(rawNumber);
  const title = readText(formData, "title");
  const session_date = readText(formData, "session_date");
  const start_time = readText(formData, "start_time");
  const end_time = readText(formData, "end_time");
  const mode = readText(formData, "mode");
  const meet_url = readText(formData, "meet_url");

  if (!program_title || !title) return { error: "Program dan judul sesi wajib diisi." };
  if (!/^\d$/.test(rawNumber) || session_number < 1 || session_number > TOTAL_SESSIONS) {
    return { error: "Nomor sesi harus 1 sampai 6." };
  }
  if (!isValidDate(session_date)) return { error: "Tanggal sesi tidak valid." };
  if (!(timeInSeconds(end_time) > timeInSeconds(start_time))) {
    return { error: "Jam selesai harus setelah jam mulai." };
  }
  if (mode !== "Online" && mode !== "Offline") return { error: "Pilih mode sesi yang valid." };
  if (meet_url && !isValidMeetUrl(meet_url)) return { error: "Gunakan tautan Google Meet yang valid." };

  return {
    data: { program_title, session_number, title, session_date, start_time, end_time, mode, meet_url },
  };
}

export function parseAnnouncement(formData: FormData): Parsed<Omit<AdminAnnouncement, "id">> {
  const title = readText(formData, "title");
  if (!title) return { error: "Judul pengumuman wajib diisi." };
  return { data: { title, body: readText(formData, "body") } };
}
