import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PublicProgram } from "@/features/programs/public";

const program: PublicProgram = {
  id: "p1",
  slug: "image-processing",
  tag: "Pelatihan Genap",
  title: "IMAGE PROCESSING",
  label: "Pelatihan Genap - IMAGE PROCESSING",
  description: "Belajar pengolahan citra dengan OpenCV.",
  schedule: "6 sesi",
  prerequisites: "Dasar Python",
  isOpen: true,
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("ProgramCourseJsonLd", () => {
  it("publishes each program as Course data on the public page", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://workshop.example");
    const { default: ProgramCourseJsonLd } = await import("@/components/ProgramCourseJsonLd");
    const html = renderToStaticMarkup(<ProgramCourseJsonLd programs={[program]} />);
    const page = new DOMParser().parseFromString(html, "text/html");
    const scripts = page.querySelectorAll('script[type="application/ld+json"]');

    expect(scripts).toHaveLength(1);
    expect(JSON.parse(scripts[0].textContent ?? "null")).toEqual({
      "@context": "https://schema.org",
      "@type": "Course",
      name: program.label,
      description: program.description,
      url: "https://workshop.example/#programs",
      provider: {
        "@type": "Organization",
        name: "Workshop KMTETI",
        url: "https://workshop.example/",
      },
    });
  });

  it("escapes script delimiters in program text", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://workshop.example");
    const { default: ProgramCourseJsonLd } = await import("@/components/ProgramCourseJsonLd");
    const malicious = {
      ...program,
      title: "</script><script>alert(1)</script>",
      label: "Pelatihan Genap - </script><script>alert(1)</script>",
    };
    const html = renderToStaticMarkup(<ProgramCourseJsonLd programs={[malicious]} />);
    const page = new DOMParser().parseFromString(html, "text/html");

    expect(page.querySelectorAll("script")).toHaveLength(1);
    expect(html).toContain("\\u003c/script>");
    expect(html).not.toContain("</script><script>");
    expect(JSON.parse(page.querySelector("script")?.textContent ?? "null")).toMatchObject({
      name: malicious.label,
    });
  });

  it("renders nothing when there are no programs", async () => {
    const { default: ProgramCourseJsonLd } = await import("@/components/ProgramCourseJsonLd");

    expect(renderToStaticMarkup(<ProgramCourseJsonLd programs={[]} />)).toBe("");
  });
});
