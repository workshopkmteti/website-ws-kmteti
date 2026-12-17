import { programLabel } from "@/features/programs/label";

export const PUBLIC_PROGRAM_COLUMNS =
  "id, slug, tag, title, description, schedule, prerequisites, is_open";

export type PublicProgramRow = {
  id: string;
  slug: string;
  tag: string;
  title: string;
  description: string | null;
  schedule: string | null;
  prerequisites: string | null;
  is_open: boolean;
};

export type PublicProgram = {
  id: string;
  slug: string;
  tag: string;
  title: string;
  label: string;
  description: string;
  schedule: string;
  prerequisites: string;
  isOpen: boolean;
};

function cleanText(value: string | null | undefined): string {
  return value?.trim() ?? "";
}

export function toPublicProgram(row: PublicProgramRow): PublicProgram {
  const tag = cleanText(row.tag);
  const title = cleanText(row.title);

  return {
    id: row.id,
    slug: row.slug,
    tag,
    title,
    label: programLabel({ tag, title }),
    description: cleanText(row.description),
    schedule: cleanText(row.schedule),
    prerequisites: cleanText(row.prerequisites),
    isOpen: Boolean(row.is_open),
  };
}

export function programStatusLabel(isOpen: boolean): string {
  return isOpen ? "Pendaftaran Dibuka" : "Pendaftaran Ditutup";
}
