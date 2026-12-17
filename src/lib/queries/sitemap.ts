import type { MetadataRoute } from "next";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/site-url";

const homeEntry: MetadataRoute.Sitemap[number] = {
  url: new URL("/", siteUrl).href,
  changeFrequency: "weekly",
  priority: 1,
};

export async function getSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("programs")
      .select("created_at")
      .order("created_at", { ascending: false })
      .limit(1);

    if (error || !data?.length) return [homeEntry];

    const { created_at: createdAt } = data[0] as { created_at: string };
    const lastModified = new Date(createdAt);
    if (Number.isNaN(lastModified.getTime())) return [homeEntry];

    return [{ ...homeEntry, lastModified }];
  } catch {
    return [homeEntry];
  }
}
