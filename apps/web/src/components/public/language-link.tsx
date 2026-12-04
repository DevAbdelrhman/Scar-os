"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { counterpartHref } from "@/i18n/href";

/** Link to the same page in the other language (decision 1: no redirect, the switch links to the counterpart URL). */
export function LanguageLink({ locale, label, title, className = "ps-lang" }: { locale: Locale; label: string; title: string; className?: string }) {
  const pathname = usePathname() ?? "/";
  const other = locale === "en" ? "ar" : "en";
  return (
    <Link className={className} href={counterpartHref(pathname)} hrefLang={other} lang={other} title={title} aria-label={title}>
      {label}
    </Link>
  );
}
