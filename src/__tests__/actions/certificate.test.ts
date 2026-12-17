// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCertificateEligibilityAction, submitFinalProjectAction } from "@/actions/lms";
import { GET as downloadCertificate } from "@/app/api/certificate/route";
import { programLabel } from "@/features/programs/label";
import { getCertificateDataForUser } from "@/lib/queries/lms";
import { createSupabaseQueryMock } from "../helpers/supabaseQueryMock";

const mockGetUser = vi.fn();
const supabase = createSupabaseQueryMock();

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: supabase.from,
  })),
}));

const projectUrl = "https://github.com/kmteti/matlab";
const programTitle = programLabel({ tag: "Pelatihan Genap", title: "MatLab" });
const registration = {
  id: "827e1b71-5591-41e8-a011-c0a9299d39d7",
  program_title: programTitle,
  final_projects: { project_url: projectUrl },
  attendance_records: Array.from({ length: 4 }, () => ({ present: true })),
};

function requestCertificate(registrationId?: string) {
  const url = new URL("http://localhost/api/certificate");
  if (registrationId !== undefined) url.searchParams.set("registrationId", registrationId);
  return downloadCertificate(new Request(url));
}

beforeEach(() => {
  supabase.reset();
  mockGetUser.mockResolvedValue({
    data: { user: { id: "user-1", email: "alya@ugm.ac.id" } },
    error: null,
  });
});

describe("certificate data", () => {
  it("lists every approved registration with its own project and absences", async () => {
    const otherProgram = programLabel({ tag: "Pelatihan Genap", title: "Proteus" });
    supabase.setTable("registrations", [
      registration,
      {
        id: "07a196ac-007d-4361-8358-d4ad1e38691c",
        program_title: otherProgram,
        final_projects: [],
        attendance_records: [{ present: false }],
      },
    ]);

    expect(await getCertificateDataForUser()).toEqual([
      { registrationId: registration.id, programTitle, submittedUrl: projectUrl, absences: 2 },
      {
        registrationId: "07a196ac-007d-4361-8358-d4ad1e38691c",
        programTitle: otherProgram,
        submittedUrl: null,
        absences: 6,
      },
    ]);
    expect(supabase.callsFor("registrations", "eq").map(({ args }) => args)).toEqual([
      ["user_id", "user-1"],
      ["payment_status", "approved"],
    ]);
  });

  it("returns an empty list when there are no approved registrations", async () => {
    expect(await getCertificateDataForUser()).toEqual([]);
  });

  it("returns an empty list without a session", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    expect(await getCertificateDataForUser()).toEqual([]);
    expect(supabase.callsFor("registrations", "select")).toEqual([]);
  });
});

describe("final project submission", () => {
  it("upserts by registration ID so a new URL replaces the earlier submission", async () => {
    expect(await submitFinalProjectAction(registration.id, ` ${projectUrl} `)).toEqual({ ok: true });

    const replacement = "https://youtu.be/final-project";
    expect(await submitFinalProjectAction(registration.id, replacement)).toEqual({ ok: true });
    expect(supabase.callsFor("final_projects", "upsert").map(({ args }) => args)).toEqual([
      [{ registration_id: registration.id, project_url: projectUrl }, { onConflict: "registration_id" }],
      [{ registration_id: registration.id, project_url: replacement }, { onConflict: "registration_id" }],
    ]);
  });

  it("rejects URLs outside the supported providers before writing", async () => {
    expect(await submitFinalProjectAction(registration.id, "https://example.com/project")).toMatchObject({
      ok: false,
    });
    expect(supabase.callsFor("final_projects", "upsert")).toEqual([]);
  });

  it("requires a session before writing", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    expect(await submitFinalProjectAction(registration.id, projectUrl)).toEqual({
      ok: false,
      error: "Unauthorized",
    });
    expect(supabase.callsFor("final_projects", "upsert")).toEqual([]);
  });
});

describe("certificate eligibility action", () => {
  it("returns the requested registration's eligibility", async () => {
    supabase.setTable("registrations", [registration]);

    expect(await getCertificateEligibilityAction(registration.id)).toEqual({
      ok: true,
      data: { eligible: true, absences: 2, finalProjectSubmitted: true },
    });
  });

  it("returns no eligibility data without an approved registration for the participant", async () => {
    expect(await getCertificateEligibilityAction(registration.id)).toMatchObject({ ok: false });
  });
});

describe("certificate download", () => {
  it("rejects a request without a registration ID", async () => {
    expect((await requestCertificate()).status).toBe(400);
  });

  it("rejects a request without a session", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    expect((await requestCertificate(registration.id)).status).toBe(401);
  });

  it("rejects a malformed registration ID at the request boundary", async () => {
    expect((await requestCertificate("invalid")).status).toBe(400);
    expect(supabase.callsFor("registrations", "select")).toEqual([]);
  });

  it("only queries the requested approved registration for the signed-in participant", async () => {
    expect((await requestCertificate(registration.id)).status).toBe(404);
    expect(supabase.callsFor("registrations", "eq").map(({ args }) => args)).toEqual(
      expect.arrayContaining([
        ["id", registration.id],
        ["user_id", "user-1"],
        ["payment_status", "approved"],
      ]),
    );
  });

  it.each([
    { final_projects: null },
    { attendance_records: Array.from({ length: 3 }, () => ({ present: true })) },
  ])("denies a download when a requirement is missing (%j)", async (missingRequirement) => {
    supabase.setTable("registrations", [{ ...registration, ...missingRequirement }]);

    expect((await requestCertificate(registration.id)).status).toBe(403);
  });

  it("returns an error when the eligibility query fails", async () => {
    supabase.failTable("registrations", "database unavailable");

    expect((await requestCertificate(registration.id)).status).toBe(500);
  });

  it("serves eligible participants a PDF attachment identified by their registration", async () => {
    supabase.setTable("registrations", [registration]);
    supabase.setTable("profiles", [{ full_name: "Alya Lê Putri" }]);

    const response = await requestCertificate(registration.id);

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/pdf");
    expect(response.headers.get("Content-Disposition")).toBe(
      `attachment; filename="sertifikat-WS-KMTETI-${registration.id}.pdf"`,
    );
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect(new TextDecoder().decode(bytes.subarray(0, 5))).toBe("%PDF-");
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });
});
