import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import type { TrainingMaterial } from "@/features/lms/MaterialsView";
import { TOTAL_SESSIONS, countAbsences } from "@/features/lms/eligibility";
import { unwrapRelation } from "@/utils/relation";
import { programLabel } from "@/features/programs/label";
import type { ProfileBadge, UserProfileData } from "@/types/profile";
import type { ParticipantRow, PaymentStatus } from "@/features/admin/AdminDashboardView";

const STATUS_MAP: Record<string, PaymentStatus> = {
  approved: "Terkonfirmasi",
  rejected: "Ditolak",
  pending: "Menunggu",
};

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function getCurrentUserSummary(): Promise<{ name: string; role: string }> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { name: "Peserta", role: "Peserta" };

    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, role")
      .eq("id", user.id)
      .maybeSingle();

    const name = profile?.full_name?.trim() || user.email?.split("@")[0] || "Peserta";
    const role = profile?.role === "admin" ? "Admin" : "Peserta";
    return { name, role };
  } catch {
    return { name: "Peserta", role: "Peserta" };
  }
}

const EMPTY_PROFILE: UserProfileData = {
  fullName: "",
  email: "",
  phone: "",
  nim: "",
  university: "",
  major: "",
  batch: "",
  role: "Peserta",
  badges: [],
};

export async function getUserProfileData(): Promise<UserProfileData> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return EMPTY_PROFILE;

    const [{ data: profile }, { data: approvedRegistrations }] = await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, email, phone, nim, university, major, batch, role")
        .eq("id", user.id)
        .maybeSingle(),
      supabase.from("registrations").select("id").eq("user_id", user.id).eq("payment_status", "approved"),
    ]);

    const isAdmin = profile?.role === "admin";
    const badges: ProfileBadge[] = [];
    if (isAdmin) badges.push({ label: "Admin", color: "purple" });
    else if (approvedRegistrations?.length) badges.push({ label: "Active Participant", color: "emerald" });

    return {
      fullName: profile?.full_name ?? "",
      email: profile?.email ?? user.email ?? "",
      phone: profile?.phone ?? "",
      nim: profile?.nim ?? "",
      university: profile?.university ?? "",
      major: profile?.major ?? "",
      batch: profile?.batch ?? "",
      role: isAdmin ? "Admin" : "Peserta",
      badges,
    };
  } catch {
    return EMPTY_PROFILE;
  }
}

export async function getOpenProgramsData(): Promise<string[]> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("programs")
      .select("tag, title")
      .eq("is_open", true)
      .order("created_at", { ascending: true });

    if (!data?.length) return [];
    return data.map(programLabel);
  } catch {
    return [];
  }
}

export async function getMaterialsData(): Promise<TrainingMaterial[]> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("materials")
      .select("id, program_title, session_number, title, meet_url, drive_url, file_size_bytes")
      .order("session_number", { ascending: true });

    if (!data?.length) return [];
    return data.map((row) => ({
      id: String(row.id),
      program: String(row.program_title),
      session: Number(row.session_number),
      title: String(row.title),
      date: `Sesi ${row.session_number}`,
      meetUrl: row.meet_url ? String(row.meet_url) : null,
      driveUrl: row.drive_url ? String(row.drive_url) : null,
      fileSizeLabel: formatMb(Number(row.file_size_bytes ?? 0)),
    }));
  } catch {
    return [];
  }
}

export type CertificateRegistration = {
  registrationId: string;
  programTitle: string;
  submittedUrl: string | null;
  absences: number;
};

type CertificateRegistrationRow = {
  id: string;
  program_title: string;
  final_projects: { project_url: string } | { project_url: string }[] | null;
  attendance_records: { present: boolean }[] | null;
};

function toCertificateRegistration(row: CertificateRegistrationRow): CertificateRegistration {
  return {
    registrationId: row.id,
    programTitle: row.program_title,
    submittedUrl: unwrapRelation(row.final_projects)?.project_url ?? null,
    absences: countAbsences(row.attendance_records),
  };
}

function approvedCertificateRegistrations(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
) {
  return supabase
    .from("registrations")
    .select("id, program_title, final_projects(project_url), attendance_records(present)")
    .eq("user_id", userId)
    .eq("payment_status", "approved");
}

export async function getCertificateDataForUser(): Promise<{
  registrationId: string;
  programTitle: string;
  submittedUrl: string | null;
  absences: number;
}> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { registrationId: "reg-default", programTitle: "Workshop KMTETI", submittedUrl: null, absences: 0 };
    }

    const { data: reg } = await supabase
      .from("registrations")
      .select("id, program_title")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!reg) {
      return { registrationId: "reg-default", programTitle: "Workshop KMTETI", submittedUrl: null, absences: 0 };
    }

    const { data: project } = await supabase
      .from("final_projects")
      .select("project_url")
      .eq("registration_id", reg.id)
      .maybeSingle();

    const { data: attendance } = await supabase
      .from("attendance_records")
      .select("present")
      .eq("registration_id", reg.id);

    const absences = countAbsences(attendance);

    return {
      registrationId: String(reg.id),
      programTitle: String(reg.program_title),
      submittedUrl: project?.project_url ? String(project.project_url) : null,
      absences,
    };
  } catch {
    return { registrationId: "reg-default", programTitle: "Workshop KMTETI", submittedUrl: null, absences: 0 };
  }
}

export async function getCertificateDataForRegistration(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
  registrationId: string,
): Promise<CertificateRegistration | null> {
  const { data, error } = await approvedCertificateRegistrations(supabase, userId)
    .eq("id", registrationId)
    .maybeSingle();
  if (error) throw new Error("Gagal memuat pendaftaran pelatihan.", { cause: error });

  return data ? toCertificateRegistration(data) : null;
}

export async function getCertificateParticipantName(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  user: { id: string; email?: string },
): Promise<string> {
  const { data, error } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw new Error("Gagal memuat profil peserta.", { cause: error });

  return data?.full_name?.trim() || user.email || "Peserta Workshop KMTETI";
}

const PROOF_URL_TTL_SECONDS = 60 * 60;

export async function getAdminParticipantsData(): Promise<ParticipantRow[]> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return [];

    const { data: callerProfile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (callerProfile?.role !== "admin") return [];

    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from("registrations")
      .select(
        "id, program_title, payment_status, proof_path, rejection_reason, refund_notified_at, profiles(full_name, email), attendance_records(session_number, present), final_projects(id)",
      )
      .order("created_at", { ascending: false });

    if (!data?.length) return [];

    const proofPaths = data.map((row) => String(row.proof_path ?? "")).filter(Boolean);
    const { data: signedUrls } = proofPaths.length
      ? await admin.storage.from("commitment_proofs").createSignedUrls(proofPaths, PROOF_URL_TTL_SECONDS)
      : { data: [] };
    const proofUrlByPath = new Map(
      (signedUrls ?? []).map((entry) => [String(entry.path), entry.signedUrl ?? null]),
    );

    return data.map((row) => {
      const profile = (unwrapRelation(row.profiles) ?? {}) as { full_name?: string; email?: string };
      const records = Array.isArray(row.attendance_records) ? row.attendance_records : [];
      const sessions = Array.from({ length: TOTAL_SESSIONS }, (_, idx) => {
        const match = records.find((r) => Number(r.session_number) === idx + 1);
        return Boolean(match?.present);
      });
      const finalProjects = Array.isArray(row.final_projects) ? row.final_projects : [];

      return {
        id: String(row.id),
        name: profile.full_name?.trim() || profile.email || "Peserta",
        email: profile.email || "",
        program: String(row.program_title),
        paymentStatus: STATUS_MAP[String(row.payment_status)] ?? "Menunggu",
        sessions,
        finalProjectSubmitted: finalProjects.length > 0,
        proofUrl: proofUrlByPath.get(String(row.proof_path)) ?? null,
        rejectionReason: row.rejection_reason ? String(row.rejection_reason) : null,
        refundNotified: Boolean(row.refund_notified_at),
      };
    });
  } catch {
    return [];
  }
}

export async function getAdminProgramLabels(): Promise<string[]> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("programs")
      .select("tag, title")
      .order("created_at", { ascending: true });

    return (data ?? []).map(programLabel);
  } catch {
    return [];
  }
}
