import type { Announcement, ScheduleEntry, StatCard } from "@/types/dashboard";

export type ScheduleRow = {
  id: string;
  program_title: string;
  title: string;
  session_date: string;
  start_time: string;
  end_time: string;
  mode: "Online" | "Offline";
};

export type AnnouncementRow = {
  id: string;
  title: string;
  body: string;
  created_at: string;
};

export type StatSummary = {
  activeTrainings: number;
  sessionsAttended: number;
  sessionsTotal: number;
  finalProjectsSubmitted: number;
  certificatesEligible: number;
};

export function getGreetingByHour(hour: number): string {
  if (hour >= 5 && hour < 12) return "G'morning";
  if (hour >= 12 && hour < 15) return "G'noon";
  if (hour >= 15 && hour < 18) return "G'afternoon";
  return "G'evening";
}

export function toScheduleEntry(row: ScheduleRow): ScheduleEntry {
  const day = new Date(`${row.session_date}T00:00:00Z`);

  return {
    id: row.id,
    dayName: day.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }).toUpperCase(),
    month: day.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }).toUpperCase(),
    date: day.getUTCDate(),
    title: row.title,
    trainingName: row.program_title,
    timeStart: row.start_time.slice(0, 5),
    timeEnd: row.end_time.slice(0, 5),
    mode: row.mode,
    dotColor: row.mode === "Online" ? "green" : "purple",
  };
}

export function toAnnouncement(row: AnnouncementRow): Announcement {
  return {
    id: row.id,
    iconSrc: "/pengumumanicon.svg",
    title: row.title,
    date: new Date(row.created_at).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    }),
    body: row.body,
  };
}

export function buildStatCards(summary: StatSummary): StatCard[] {
  return [
    {
      iconSrc: "/pelatihanicon.svg",
      label: "Pelatihan",
      value: String(summary.activeTrainings),
      sub: "Aktif",
    },
    {
      iconSrc: "/jadwalicon.svg",
      label: "Kehadiran",
      value: `${summary.sessionsAttended} / ${summary.sessionsTotal}`,
      sub: "Sesi hadir",
    },
    {
      iconSrc: "/penugasanicon.svg",
      label: "Final Project",
      value: `${summary.finalProjectsSubmitted} / ${summary.activeTrainings}`,
      sub: "Terkirim",
    },
    {
      iconSrc: "/materiicon.svg",
      label: "Sertifikat",
      value: String(summary.certificatesEligible),
      sub: "Memenuhi syarat",
    },
  ];
}
