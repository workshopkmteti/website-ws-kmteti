import { getPublicPrograms } from "@/lib/queries/programs";
import { siteUrl } from "@/lib/site-url";

export const revalidate = 3600;

const siteName = "Workshop KMTETI";

function registrationUrl(): string {
  return new URL("/auth/register", siteUrl).href;
}

function programSection(programs: Awaited<ReturnType<typeof getPublicPrograms>>): string {
  if (programs.length === 0) {
    return "## Program\n\nDaftar program belum tersedia saat ini. Kunjungi situs untuk informasi terbaru.\n";
  }

  const items = programs
    .map((program) => {
      const details = [
        `- Deskripsi: ${program.description || "-"}`,
        `- Jadwal: ${program.schedule || "-"}`,
        `- Prasyarat: ${program.prerequisites || "-"}`,
        `- Status pendaftaran: ${program.isOpen ? "Buka" : "Tutup"}`,
      ];
      return `### ${program.label}\n${details.join("\n")}`;
    })
    .join("\n\n");

  return `## Program\n\n${items}\n`;
}

export async function GET(): Promise<Response> {
  const programs = await getPublicPrograms();

  const body = `# ${siteName}

> ${siteName} adalah program pelatihan terstruktur dari KMTETI untuk mahasiswa Teknik Elektro dan Teknologi Informasi serta mahasiswa Universitas Gadjah Mada.

${programSection(programs)}
## Cara mendaftar

Daftar melalui situs Workshop KMTETI dengan membuat akun, memilih program, lalu mengunggah bukti commitment fee.
Halaman pendaftaran: ${registrationUrl()}

## Syarat sertifikat

Peserta berhak mendapatkan sertifikat jika mengirim final project DAN memiliki jumlah ketidakhadiran maksimal 2 dari 6 sesi.

## Commitment fee

Bukti transfer commitment fee diunggah saat pendaftaran dalam format gambar dengan ukuran maksimal 1 MB.
Commitment fee dikembalikan bagi peserta yang memenuhi syarat.

## Kontak

- Instagram: @workshop.kmteti
- Email: workshop.kmteti@ugm.ac.id
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
