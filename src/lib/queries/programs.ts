import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  PUBLIC_PROGRAM_COLUMNS,
  toPublicProgram,
  type PublicProgram,
  type PublicProgramRow,
} from "@/features/programs/public";

export async function getPublicPrograms(): Promise<PublicProgram[]> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("programs")
      .select(PUBLIC_PROGRAM_COLUMNS)
      .order("is_open", { ascending: false })
      .order("created_at", { ascending: true });

    if (error || !data?.length) return [];
    return (data as PublicProgramRow[]).map(toPublicProgram);
  } catch {
    return [];
  }
}
