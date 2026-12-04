import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";

export const metadata: Metadata = { title: getDictionary("ar").meta.notFound.title, robots: { index: false } };

/** Any unknown /ar/... path renders the Arabic 404 (app/ar/not-found.tsx) with a real 404 status. */
export default function Missing() {
  notFound();
}
