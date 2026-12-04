"use client";

import { useEffect } from "react";
import { dirOf, type Locale } from "@/i18n/config";

/**
 * Keeps <html lang/dir> in step with the page after client-side navigation between /... and /ar/...
 * (the head script in app/layout.tsx sets them before first paint).
 */
export function HtmlLang({ locale }: { locale: Locale }) {
  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = dirOf(locale);
  }, [locale]);
  return null;
}
