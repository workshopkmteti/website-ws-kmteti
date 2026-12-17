import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/dashboard",
        "/api",
        "/auth",
        "/profile",
        "/materials",
        "/attendance",
        "/assignment",
        "/certificate",
        "/competition",
        "/team-match",
        "/course",
        "/register",
        "/payment",
        "/jadwal",
        "/pengumuman",
      ],
    },
    sitemap: new URL("/sitemap.xml", siteUrl).href,
  };
}
