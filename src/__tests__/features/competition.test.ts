import { describe, expect, it } from "vitest";
import {
  formatDue,
  getCompetitionStatus,
  guidebookPreviewUrl,
  searchCompetitions,
  timeRemaining,
  validCompetitionHref,
  type CompetitionSummary,
} from "@/features/competition/summary";

const dueAt = "2026-02-19T22:00:00+07:00";
const now = Date.parse("2026-02-17T20:00:00+07:00");
const registerHref = "https://example.com/register";

describe("competition status", () => {
  it.each([
    ["Ongoing", registerHref, false, now],
    ["Upcoming", null, false, now],
    ["Registered", registerHref, true, now],
    ["Closed", registerHref, false, Date.parse(dueAt)],
    ["Closed", registerHref, true, Date.parse(dueAt)],
  ] as const)("derives %s from registration availability and the deadline", (status, href, registered, at) => {
    expect(getCompetitionStatus({ dueAt, registerHref: href, registered }, at)).toBe(status);
  });
});

describe("competition links", () => {
  it.each([null, "", "//example.com", "/\\example.com", "javascript:alert(1)"])(
    "ignores an unavailable or unsafe link %s",
    (href) => { expect(validCompetitionHref(href)).toBeNull(); },
  );

  it.each(["/competition/robotics", registerHref])("accepts the configured link %s", (href) => {
    expect(validCompetitionHref(href)).toBe(href);
  });
});

describe("competition presentation", () => {
  it("formats the due date in Jakarta", () => {
    expect(formatDue(dueAt)).toBe("Thursday, 19 February 2026, 10.00 PM");
  });

  it("counts down to the deadline", () => {
    expect(timeRemaining(dueAt, now)).toBe("2 days 2 hours remaining");
    expect(timeRemaining(dueAt, Date.parse(dueAt))).toBe("Closed");
  });

  it("uses the preview mode for a Google Drive guidebook", () => {
    expect(guidebookPreviewUrl("https://drive.google.com/file/d/123/view?usp=sharing")).toBe(
      "https://drive.google.com/file/d/123/preview",
    );
  });

  it("keeps a direct guidebook URL intact", () => {
    expect(guidebookPreviewUrl("https://example.com/guidebook.pdf")).toBe(
      "https://example.com/guidebook.pdf",
    );
  });

  const competitions: CompetitionSummary[] = [
    { slug: "web", title: "Web Summit", event: "TETI Week", status: "Closed", dueAt },
    { slug: "robot", title: "Robot Challenge", event: "TETI Week", status: "Ongoing", dueAt },
    { slug: "security", title: "Security Challenge", event: "TETI Week", status: "Ongoing", dueAt: "2026-02-19T18:00:00+01:00" },
  ];

  it("searches event names, filters status, and sorts titles", () => {
    expect(searchCompetitions(competitions, { query: " teti ", status: "Ongoing", sort: "title" })
      .map(({ slug }) => slug)).toEqual(["robot", "security"]);
  });

  it("sorts deadline instants across time zones", () => {
    expect(searchCompetitions(competitions, { query: "challenge", status: "All", sort: "due" })
      .map(({ slug }) => slug)).toEqual(["robot", "security"]);
  });
});
