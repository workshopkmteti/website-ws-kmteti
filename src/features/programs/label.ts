export type ProgramIdentity = { tag: string; title: string };

/** Registrations, materials and schedules reference a program by this label. */
export function programLabel(program: ProgramIdentity): string {
  return `${program.tag} - ${program.title}`;
}
