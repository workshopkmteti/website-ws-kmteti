export type CompetitionStatus = "Ongoing" | "Registered" | "Upcoming" | "Closed";

export type CompetitionSummary = {
  slug: string;
  title: string;
  event: string;
  dueAt: string;
  status: CompetitionStatus;
};

export type CompetitionDetail = CompetitionSummary & {
  about: string;
  guidebookUrl: string | null;
};

export const COMPETITION_STATUSES: CompetitionStatus[] = [
  "Ongoing",
  "Registered",
  "Upcoming",
  "Closed",
];

export function getCompetitionStatus(
  { dueAt, registerHref, registered }: { dueAt: string; registerHref: string | null; registered: boolean },
  now = Date.now(),
): CompetitionStatus {
  if (Date.parse(dueAt) <= now) return "Closed";
  if (registered) return "Registered";
  return registerHref ? "Ongoing" : "Upcoming";
}

export function validCompetitionHref(href: string | null): string | null {
  const value = href?.trim();
  if (!value) return null;

  if (value.startsWith("/") && !value.startsWith("//") && !/[\\\s]/.test(value)) return value;
  if (/^https?:\/\//i.test(value) && URL.canParse(value)) return new URL(value).href;

  return null;
}

export function guidebookPreviewUrl(url: string): string {
  if (URL.parse(url)?.hostname !== "drive.google.com") return url;
  return url.replace(/\/(view|edit)(\?[^#]*)?(#.*)?$/, "/preview");
}

const DUE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Jakarta",
});

export function formatDue(dueAt: string) {
  const parts = Object.fromEntries(
    DUE_FORMAT.formatToParts(new Date(dueAt)).map((part) => [part.type, part.value]),
  );
  return `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year}, ${parts.hour}.${parts.minute} ${parts.dayPeriod.toUpperCase()}`;
}

export function timeRemaining(dueAt: string, now = Date.now()) {
  const millisecondsLeft = Date.parse(dueAt) - now;
  if (millisecondsLeft <= 0) return "Closed";

  const hoursLeft = Math.floor(millisecondsLeft / 3_600_000);
  return `${Math.floor(hoursLeft / 24)} days ${hoursLeft % 24} hours remaining`;
}

export function searchCompetitions(competitions: CompetitionSummary[], {
  query,
  status,
  sort,
}: {
  query: string;
  status: string;
  sort: "due" | "title";
}) {
  const needle = query.trim().toLowerCase();

  return competitions.filter(
    (competition) =>
      (status === "All" || competition.status === status) &&
      `${competition.title} ${competition.event}`.toLowerCase().includes(needle),
  ).sort((a, b) =>
    sort === "title" ? a.title.localeCompare(b.title) : Date.parse(a.dueAt) - Date.parse(b.dueAt),
  );
}
