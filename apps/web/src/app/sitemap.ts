import type { MetadataRoute } from "next";
import { staticCaseStudies } from "@/content/case-studies";
import { team } from "@/content/team";
import { localeHref } from "@/i18n/href";

const baseUrl = "https://scar-group.com";

// Every public page in both languages: English at the current URLs, Arabic under /ar (decision 1).
// API case studies are not listed: they are fetched at request time and may not exist at build.
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; priority: number; changeFrequency: "weekly" | "monthly" | "yearly" }[] = [
    { path: "/", priority: 1, changeFrequency: "weekly" },
    { path: "/about", priority: 0.8, changeFrequency: "monthly" },
    { path: "/divisions", priority: 0.8, changeFrequency: "monthly" },
    { path: "/projects", priority: 0.8, changeFrequency: "weekly" },
    ...staticCaseStudies.map((c) => ({ path: `/projects/${c.slug}`, priority: 0.7, changeFrequency: "monthly" as const })),
    { path: "/insights", priority: 0.5, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.7, changeFrequency: "yearly" },
    { path: "/careers", priority: 0.6, changeFrequency: "monthly" },
    ...team.map((m) => ({ path: `/team/${m.slug}`, priority: 0.5, changeFrequency: "monthly" as const })),
    { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  ];
  const lastModified = new Date();
  const url = (path: string) => `${baseUrl}${path === "/" ? "" : path}`;

  return pages.flatMap(({ path, priority, changeFrequency }) => {
    const languages = { en: url(path), ar: `${baseUrl}${localeHref("ar", path)}`, "x-default": url(path) };
    return [
      { url: languages.en, lastModified, changeFrequency, priority, alternates: { languages } },
      { url: languages.ar, lastModified, changeFrequency, priority, alternates: { languages } },
    ];
  });
}
