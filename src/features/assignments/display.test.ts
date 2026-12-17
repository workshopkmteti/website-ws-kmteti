import { describe, expect, it, vi } from "vitest";
import { assignmentTiming } from "./display";

const assignment = {
  opened_at: "2026-12-17T02:00:00Z",
  due_at: "2026-12-17T04:00:00Z",
};

describe("assignmentTiming", () => {
  it("uses the same clock for availability and time remaining", () => {
    const clock = vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-17T02:30:00Z"));
    try {
      expect(assignmentTiming(assignment)).toEqual({ availability: "open", remaining: "1h 30m" });
      expect(clock).toHaveBeenCalledTimes(1);
    } finally {
      clock.mockRestore();
    }
  });
});
