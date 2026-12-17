/** Supabase returns an embedded relation as an object or a single-item array depending on the foreign key. */
export function unwrapRelation<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}
