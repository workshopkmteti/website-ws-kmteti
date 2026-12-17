import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "test-font" });
  return { Montserrat: font, JetBrains_Mono: font, Quicksand: font };
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("root SEO metadata", () => {
  it("uses the configured site URL and Indonesian metadata", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://workshop.example");
    const { metadata } = await import("@/app/layout");

    expect(metadata.metadataBase).toEqual(new URL("https://workshop.example/"));
    expect(metadata.title).toMatchObject({ template: "%s | Workshop KMTETI" });
    expect(metadata.alternates?.canonical).toBe("./");
    expect(metadata.description).toMatch(
      /Workshop KMTETI.*pelatihan.*Teknik Elektro dan Teknologi Informasi.*UGM/i,
    );
    expect(metadata.keywords).toEqual(expect.arrayContaining(["KMTETI", "UGM"]));
    expect(metadata.openGraph).toMatchObject({
      type: "website",
      locale: "id_ID",
      siteName: "Workshop KMTETI",
    });
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
  });

  it("falls back to the Vercel site URL", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    const { metadata } = await import("@/app/layout");

    expect(metadata.metadataBase).toEqual(
      new URL("https://website-ws-kmteti.vercel.app/"),
    );
  });

  it("publishes the Workshop KMTETI organization", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://workshop.example");
    const { default: RootLayout } = await import("@/app/layout");
    const html = renderToStaticMarkup(<RootLayout><main /></RootLayout>);
    const page = new DOMParser().parseFromString(html, "text/html");
    const script = page.querySelector('script[type="application/ld+json"]');

    expect(JSON.parse(script?.textContent ?? "null")).toEqual({
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Workshop KMTETI",
      url: "https://workshop.example/",
      logo: "https://workshop.example/logowsdankmteti.svg",
      parentOrganization: {
        "@type": "Organization",
        name: "KMTETI - Keluarga Mahasiswa Teknik Elektro dan Teknologi Informasi, Universitas Gadjah Mada",
      },
    });
  });
});
