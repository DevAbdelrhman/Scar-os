import "server-only";
import type { Locale } from "@/i18n/config";
import { getStaticCase } from "./case-studies";

// Server-side read of the existing public endpoint (decision 12): same URL and contract as before,
// GET /api/v1/public/case-studies?language=, through API_UPSTREAM. A 2.5 s timeout and a silent
// fallback keep pages fast and whole when the API is down (static cases still render).
export type ApiCaseStudy = {
  id: number;
  slug: string;
  title: string;
  summary: string;
  body: string;
  language: Locale;
};

const upstream = (process.env.API_UPSTREAM ?? "http://127.0.0.1:8000").replace(/\/$/, "");

function isCase(value: unknown): value is ApiCaseStudy {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return typeof v.slug === "string" && typeof v.title === "string" && typeof v.summary === "string";
}

export async function fetchCaseStudies(locale: Locale): Promise<ApiCaseStudy[]> {
  try {
    const response = await fetch(`${upstream}/api/v1/public/case-studies?language=${locale}`, {
      signal: AbortSignal.timeout(2500),
      next: { revalidate: 300 },
    });
    if (!response.ok) return [];
    const data: unknown = await response.json();
    if (!Array.isArray(data)) return [];
    // A static case owns its slug.
    return data.filter(isCase).filter((c) => !getStaticCase(c.slug)).map((c) => ({ ...c, body: c.body ?? "" }));
  } catch {
    return [];
  }
}

export async function fetchCaseStudy(locale: Locale, slug: string): Promise<ApiCaseStudy | undefined> {
  const all = await fetchCaseStudies(locale);
  return all.find((c) => c.slug === slug);
}
