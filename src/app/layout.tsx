import type { Metadata } from "next";
import { Montserrat, JetBrains_Mono, Quicksand } from "next/font/google";
import JsonLd from "@/components/JsonLd";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const quicksand = Quicksand({
  variable: "--font-quicksand",
  subsets: ["latin"],
});

const siteName = "Workshop KMTETI";
const siteTitle = "Workshop KMTETI — Tumbuh Bersama";
const description =
  "Workshop KMTETI menyelenggarakan pelatihan dan workshop untuk mahasiswa Teknik Elektro dan Teknologi Informasi serta mahasiswa Universitas Gadjah Mada (UGM). Temukan program dan informasi pendaftaran.";

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: siteTitle,
    template: `%s | ${siteName}`,
  },
  description,
  keywords: [
    "Workshop KMTETI",
    "pelatihan",
    "workshop",
    "KMTETI",
    "Teknik Elektro dan Teknologi Informasi",
    "Universitas Gadjah Mada",
    "UGM",
  ],
  alternates: { canonical: "./" },
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName,
    title: siteTitle,
    description,
    url: "./",
  },
  twitter: { card: "summary_large_image" },
};

const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: siteName,
  url: siteUrl.href,
  logo: new URL("/logowsdankmteti.svg", siteUrl).href,
  parentOrganization: {
    "@type": "Organization",
    name: "KMTETI - Keluarga Mahasiswa Teknik Elektro dan Teknologi Informasi, Universitas Gadjah Mada",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${montserrat.variable} ${jetbrainsMono.variable} ${quicksand.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#1e0339] text-[#ebe6f0]">
        <JsonLd data={organization} />
        {children}
      </body>
    </html>
  );
}
