import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Faq from "@/components/Faq";

describe("Faq FAQPage structured data", () => {
  it("renders FAQPage JSON-LD using the visible questions and answers", () => {
    const html = renderToStaticMarkup(<Faq />);
    const page = new DOMParser().parseFromString(html, "text/html");
    const scripts = page.querySelectorAll('script[type="application/ld+json"]');

    expect(scripts).toHaveLength(1);
    expect(JSON.parse(scripts[0].textContent ?? "null")).toEqual({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "Siapa saja yang boleh mendaftar pelatihan Workshop KMTETI?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Pelatihan terbuka untuk mahasiswa DTETI (Teknik Elektro dan Teknologi Informasi) serta mahasiswa UGM umum untuk program pelatihan terbuka.",
          },
        },
        {
          "@type": "Question",
          name: "Bagaimana aturan commitment fee dan pengembaliannya?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Peserta mengunggah bukti commitment fee (maks 1 MB) saat mendaftar. Commitment fee dikembalikan 100% di akhir pelatihan jika peserta memenuhi syarat kehadiran dan mengumpulkan final project.",
          },
        },
        {
          "@type": "Question",
          name: "Apa syarat untuk mendapatkan sertifikat kelulusan?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Peserta wajib mengumpulkan final project dan memiliki jumlah ketidakhadiran maksimal 2 dari 6 sesi pelatihan.",
          },
        },
        {
          "@type": "Question",
          name: "Di mana materi pelatihan dan link Google Meet dibagikan?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Setelah login dan terkonfirmasi, peserta dapat mengakses materi dan tautan Google Meet langsung melalui menu Materi di dashboard.",
          },
        },
      ],
    });
  });
});
