import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseQueryMock } from "@/__tests__/helpers/supabaseQueryMock";
import { programLabel } from "@/features/programs/label";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { listParticipantAssignments } from "@/lib/queries/assignments";
import { submitAssignmentAction } from "@/actions/assignments";
import { recordGradeAction } from "@/actions/admin";

const { getUser, invalidatePath, participant, admin } = vi.hoisted(() => ({
  getUser: vi.fn(),
  invalidatePath: vi.fn(),
  participant: { from: vi.fn() },
  admin: { from: vi.fn() },
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { getUser }, from: participant.from }),
  createSupabaseAdminClient: () => admin,
}));
vi.mock("next/cache", () => ({ revalidatePath: invalidatePath }));

const participantDb = createSupabaseQueryMock();
const adminDb = createSupabaseQueryMock();
const assignmentId = "2f90c4fd-2011-4195-9fab-98956b2a607e";
const submissionId = "71db30b2-bd67-4db7-92d3-ba8b0d4b135f";
const program = programLabel({ tag: "Bootcamp", title: "Database" });
const assignment = {
  id: assignmentId,
  program_title: program,
  title: "Schema design",
  instruction: "Share your project link.",
  opened_at: "2026-12-17T02:00:00Z",
  due_at: "2026-12-17T03:00:00Z",
  created_at: "2026-12-10T02:00:00Z",
  attachment_url: null,
  assignment_submissions: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-17T02:30:00Z"));
  participantDb.reset();
  adminDb.reset();
  participant.from.mockImplementation(participantDb.from);
  admin.from.mockImplementation(adminDb.from);
  getUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
  participantDb.setTable("registrations", [{ id: "registration-1", program_title: program }]);
  participantDb.setTable("assignments", [assignment]);
  adminDb.setTable("profiles", [{ role: "admin" }]);
  adminDb.setTable("assignment_submissions", [{ assignment_id: assignmentId }]);
});

afterEach(() => vi.useRealTimers());

describe("participant assignments", () => {
  it("only requests assignments and nested submissions for the participant's approved registrations", async () => {
    const assignments = await listParticipantAssignments(await createSupabaseServerClient());

    expect(assignments).toMatchObject([{ id: assignmentId, submission: null }]);
    expect(participantDb.callsFor("registrations", "eq").map(({ args }) => args)).toEqual([
      ["user_id", "user-1"],
      ["payment_status", "approved"],
    ]);
    expect(participantDb.callsFor("assignments", "in").map(({ args }) => args)).toEqual([
      ["program_title", [program]],
      ["assignment_submissions.registration_id", ["registration-1"]],
    ]);
  });

  it("returns an empty list without querying assignments when no registration is approved", async () => {
    participantDb.setTable("registrations", []);

    await expect(listParticipantAssignments(await createSupabaseServerClient())).resolves.toEqual([]);
    expect(participant.from).not.toHaveBeenCalledWith("assignments");
  });

  it("loads the participant's grade, feedback and submitted link", async () => {
    const submission = {
      registration_id: "registration-1",
      submission_url: "https://github.com/workshop/project",
      grade: 0,
      feedback: "Please add an ER diagram.",
      graded_at: "2026-12-19T03:00:00Z",
      updated_at: "2026-12-17T02:10:00Z",
    };
    participantDb.setTable("assignments", [{ ...assignment, assignment_submissions: [submission] }]);

    await expect(listParticipantAssignments(await createSupabaseServerClient()))
      .resolves.toMatchObject([{ submission }]);
  });
});

describe("submitAssignmentAction", () => {
  it("atomically creates or edits the link for the approved registration", async () => {
    await expect(submitAssignmentAction(assignmentId, " https://github.com/workshop/project ")).resolves.toEqual({ ok: true });
    expect(participantDb.callsFor("assignment_submissions", "upsert")[0]?.args).toEqual([
      { assignment_id: assignmentId, registration_id: "registration-1", submission_url: "https://github.com/workshop/project" },
      { onConflict: "assignment_id,registration_id" },
    ]);
    expect(invalidatePath).toHaveBeenCalledWith("/assignment");
    expect(invalidatePath).toHaveBeenCalledWith(`/assignment/${assignmentId}`);
  });

  it.each([
    "https://example.org/project",
    "https://github.com.example.org/project",
    "javascript:alert(1)",
  ])("rejects the unsupported link %s", async (url) => {
    await expect(submitAssignmentAction(assignmentId, url)).resolves.toMatchObject({ ok: false });
    expect(participantDb.callsFor("assignment_submissions", "upsert")).toEqual([]);
  });

  it.each(["2026-12-17T01:59:59.999Z", "2026-12-17T03:00:00Z"])(
    "rejects submissions outside the assignment window at %s",
    async (now) => {
      vi.setSystemTime(new Date(now));
      await expect(submitAssignmentAction(assignmentId, "https://youtu.be/example")).resolves.toMatchObject({ ok: false });
      expect(participantDb.callsFor("assignment_submissions", "upsert")).toEqual([]);
    },
  );

  it("rejects assignments without an approved registration for that program", async () => {
    participantDb.setTable("assignments", [{ ...assignment, program_title: "Other program" }]);
    await expect(submitAssignmentAction(assignmentId, "https://drive.google.com/open?id=1")).resolves.toMatchObject({ ok: false });
    expect(participantDb.callsFor("assignment_submissions", "upsert")).toEqual([]);
  });

  it("reports write errors without refreshing the page", async () => {
    participantDb.failTable("assignment_submissions", "policy violation");
    await expect(submitAssignmentAction(assignmentId, "https://drive.google.com/open?id=1")).resolves.toMatchObject({ ok: false });
    expect(invalidatePath).not.toHaveBeenCalled();
  });
});

describe("recordGradeAction", () => {
  it("records a grade of zero, feedback, grading time and the authenticated admin", async () => {
    await expect(recordGradeAction(submissionId, 0, " Try again. ")).resolves.toEqual({ ok: true });
    expect(adminDb.callsFor("assignment_submissions", "update")[0]?.args).toEqual([
      { grade: 0, feedback: "Try again.", graded_at: "2026-12-17T02:30:00.000Z", graded_by: "user-1" },
    ]);
    expect(adminDb.callsFor("assignment_submissions", "eq")[0]?.args).toEqual(["id", submissionId]);
    expect(invalidatePath).toHaveBeenCalledWith(`/assignment/${assignmentId}`);
  });

  it("rejects grading by a non-admin", async () => {
    adminDb.setTable("profiles", [{ role: "participant" }]);

    await expect(recordGradeAction(submissionId, 90)).resolves.toEqual({ ok: false, error: "Forbidden" });
    expect(adminDb.callsFor("assignment_submissions", "update")).toEqual([]);
  });

  it("rejects non-finite grades", async () => {
    await expect(recordGradeAction(submissionId, Number.NaN)).resolves.toMatchObject({ ok: false });
    expect(adminDb.callsFor("assignment_submissions", "update")).toEqual([]);
  });

  it("reports a missing submission", async () => {
    adminDb.setTable("assignment_submissions", []);

    await expect(recordGradeAction(submissionId, 90)).resolves.toMatchObject({ ok: false });
    expect(invalidatePath).not.toHaveBeenCalled();
  });
});
