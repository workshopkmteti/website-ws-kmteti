import JsonLd from "@/components/JsonLd";
import { programLabel } from "@/features/programs/label";
import type { PublicProgram } from "@/features/programs/public";
import { siteUrl } from "@/lib/site-url";

const siteName = "Workshop KMTETI";

export default function ProgramCourseJsonLd({
  programs,
}: {
  programs: PublicProgram[];
}) {
  return (
    <>
      {programs.map((program) => (
        <JsonLd
          key={program.id}
          data={{
            "@context": "https://schema.org",
            "@type": "Course",
            name: programLabel(program),
            description: program.description,
            url: new URL("#programs", siteUrl).href,
            provider: {
              "@type": "Organization",
              name: siteName,
              url: siteUrl.href,
            },
          }}
        />
      ))}
    </>
  );
}
