import { assignmentAvailability } from "./availability";

const assignmentDateFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Jakarta",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export function formatAssignmentDate(date: string): string {
  return assignmentDateFormat.format(new Date(date));
}

export function assignmentTiming(assignment: Parameters<typeof assignmentAvailability>[0]) {
  const now = Date.now();
  const availability = assignmentAvailability(assignment, now);
  if (availability === "closed") return { availability, remaining: "Deadline passed" };
  if (availability === "upcoming") return { availability, remaining: "Not open yet" };

  const minutes = Math.ceil((Date.parse(assignment.due_at) - now) / 60_000);
  const remaining = minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`;
  return { availability, remaining };
}
