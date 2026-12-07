import type { Metadata } from "next";
import { NotFoundPage } from "@/components/public/pages/not-found-page";
import { getDictionary } from "@/i18n";

export const metadata: Metadata = { title: getDictionary("en").meta.notFound.title, robots: { index: false } };

export default function NotFound() {
  return <NotFoundPage locale="en" />;
}
