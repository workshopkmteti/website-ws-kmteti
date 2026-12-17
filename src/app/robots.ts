import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

const privatePaths = [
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
];

const crawlerUserAgents = [
  "*",
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "PerplexityBot",
  "Google-Extended",
  "Applebot-Extended",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: crawlerUserAgents.map((userAgent) => ({
      userAgent,
      allow: "/",
      disallow: privatePaths,
    })),
    sitemap: new URL("/sitemap.xml", siteUrl).href,
  };
}
