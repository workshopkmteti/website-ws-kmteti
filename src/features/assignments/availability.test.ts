import { describe, expect, it } from "vitest";
import { assignmentAvailability } from "./availability";

const assignment = {
  opened_at: "2026-12-17T02:00:00Z",
  due_at: "2026-12-17T03:00:00Z",
};

describe("assignmentAvailability", () => {
  it.each([
    ["2026-12-17T01:59:59.999Z", "upcoming"],
    ["2026-12-17T02:00:00Z", "open"],
    ["2026-12-17T02:59:59.999Z", "open"],
    ["2026-12-17T03:00:00Z", "closed"],
  ])("returns the assignment status at %s", (now, status) => {
    expect(assignmentAvailability(assignment, Date.parse(now))).toBe(status);
  });
});
