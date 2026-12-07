import type { Metadata } from "next";
import { type Locale, ogLocale } from "./config";
import { localeHref } from "./href";
import { getDictionary } from "./index";

// Branded 1200×630 share cards (hero image + logo + tagline), one per language.
const OG_IMAGE: Record<Locale, { url: string; width: number; height: number; alt: string }> = {
  en: { url: "/images/scar/og-en.jpg", width: 1200, height: 630, alt: "SCAR GROUP — Technology. Creativity. Intelligence." },
  ar: { url: "/images/scar/og-ar.jpg", width: 1200, height: 630, alt: "SCAR GROUP — تكنولوجيا. إبداع. ذكاء." },
};

/** Per-page metadata in the page's language, with canonical + hreflang alternates for both languages. */
export function pageMetadata({
  locale,
  path,
  title,
  description,
  image,
}: {
  locale: Locale;
  /** The English path, e.g. "/about". */
  path: string;
  /** Page title without the brand; omit on Home to use the full default title. */
  title?: string;
  description: string;
  image?: { url: string; width: number; height: number; alt?: string };
}): Metadata {
  const t = getDictionary(locale);
  const fullTitle = title ? `${title} — ${t.meta.siteName}` : t.meta.defaultTitle;
  const url = localeHref(locale, path);
  const ogImage = image ?? OG_IMAGE[locale];
  return {
    title: title ? title : { absolute: t.meta.defaultTitle },
    description,
    alternates: {
      canonical: url,
      languages: { en: path, ar: localeHref("ar", path), "x-default": path },
    },
    openGraph: {
      type: "website",
      siteName: t.meta.siteName,
      locale: ogLocale[locale],
      alternateLocale: ogLocale[locale === "en" ? "ar" : "en"],
      title: fullTitle,
      description,
      url,
      images: [ogImage],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [ogImage.url] },
  };
}
