export function assignmentAvailability(
  assignment: { opened_at: string; due_at: string },
  now = Date.now(),
): "upcoming" | "open" | "closed" {
  if (now < Date.parse(assignment.opened_at)) return "upcoming";
  return now < Date.parse(assignment.due_at) ? "open" : "closed";
}
