/// <reference types="vite/client" />
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Metadata } from "next";
import config from "../../../next.config";

const privatePageSegments = [
  "admin",
  "dashboard",
  "auth",
  "profile",
  "materials",
  "attendance",
  "assignment",
  "certificate",
  "competition",
  "team-match",
  "course",
  "register",
  "payment",
  "jadwal",
  "pengumuman",
];

const layouts = import.meta.glob<{ metadata: Metadata }>("../../app/*/layout.tsx");
const metadataRoutes = import.meta.glob<{ default: () => import("next").MetadataRoute.Robots }>("../../app/robots.ts");

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("crawler directives", () => {
  it("allows public crawling and disallows private paths", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://workshop.example/");
    const loadRobots = metadataRoutes["../../app/robots.ts"];
    expect(loadRobots).toBeDefined();
    const { default: robots } = await loadRobots();

    expect(robots()).toEqual({
      rules: {
        userAgent: "*",
        allow: "/",
        disallow: expect.arrayContaining([
          "/api",
          ...privatePageSegments.map((segment) => `/${segment}`),
        ]),
      },
      sitemap: "https://workshop.example/sitemap.xml",
    });
  });

  it.each(privatePageSegments)("sets noindex and nofollow on /%s pages", async (segment) => {
    const loadLayout = layouts[`../../app/${segment}/layout.tsx`];
    expect(loadLayout).toBeDefined();
    expect((await loadLayout()).metadata.robots).toEqual({
      index: false,
      follow: false,
    });
  });

  it("sets an HTTP crawler directive on API responses", async () => {
    expect(await config.headers?.()).toContainEqual({
      source: "/api/:path*",
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    });
  });
});
