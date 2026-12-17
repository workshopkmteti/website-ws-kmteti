import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createCertificatePdf } from "@/features/lms/certificatePdf";
import { isCertificateEligible } from "@/features/lms/eligibility";
import { getCertificateDataForRegistration, getCertificateParticipantName } from "@/lib/queries/lms";

const REGISTRATION_ID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const registrationId = searchParams.get("registrationId")?.trim();

  if (!registrationId || !REGISTRATION_ID_PATTERN.test(registrationId)) {
    return NextResponse.json({ error: "registrationId tidak valid." }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const registration = await getCertificateDataForRegistration(supabase, user.id, registrationId);
    if (!registration) {
      return NextResponse.json({ error: "Pendaftaran tidak ditemukan." }, { status: 404 });
    }

    if (!isCertificateEligible(Boolean(registration.submittedUrl), registration.absences)) {
      return NextResponse.json(
        { error: "Belum memenuhi syarat kelayakan sertifikat." },
        { status: 403 },
      );
    }

    const participantName = await getCertificateParticipantName(supabase, user);
    const { id, bytes } = await createCertificatePdf({
      registrationId: registration.registrationId,
      participantName,
      programTitle: registration.programTitle,
      issuedAt: new Date(),
    });

    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="sertifikat-${id}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Gagal membuat sertifikat." }, { status: 500 });
  }
}
