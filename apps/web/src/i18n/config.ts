// Public-site locales. English lives at the current URLs, Arabic under /ar (decision 1, 03-DECISIONS.md).
export const locales = ["en", "ar"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export function dirOf(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

/** Open Graph locale tag per language. */
export const ogLocale: Record<Locale, string> = { en: "en_US", ar: "ar_EG" };

/** A value that must exist in both languages: a missing Arabic string fails the type check. */
export type Localized<T = string> = Record<Locale, T>;

export function pick<T>(value: Localized<T>, locale: Locale): T {
  return value[locale];
}

/**
 * Arabic copy carries Latin names and numbers ("Python وC++", "27.18°", "802.11"). Left to the bidi
 * algorithm, neutral characters such as "+" and "°" can land on the wrong side. Each Latin/number run
 * is wrapped in invisible Unicode isolates (LRI … PDI) so it renders as one left-to-right unit.
 * The visible text is unchanged; "{placeholder}" tokens are left alone.
 * A standalone "و" (and) written straight onto a Latin word ("وGPS") sits against the Latin glyphs
 * and reads as part of them ("DevOpsg"), so it gets a no-break space: "و GPS" (B1).
 */
const AND_BEFORE_LATIN = /(^|[\s(«"،:])و(?=[A-Za-z0-9])/gu;

const LATIN_RUN = /(?<![{A-Za-z\d])[A-Za-z0-9](?:[A-Za-z0-9+#.°/&'-]*[A-Za-z0-9+#°])?(?: [A-Za-z0-9](?:[A-Za-z0-9+#.°/&'-]*[A-Za-z0-9+#°])?)*/gu;

export function isolateLatin(text: string): string {
  // URLs, emails and paths must stay byte-exact: isolates inside an href break the link.
  if (/^(https?:|mailto:|tel:|\/|#)/.test(text) || /^[^\s@]+@[^\s@]+$/.test(text)) return text;
  return text.replace(AND_BEFORE_LATIN, "$1و\u00a0").replace(LATIN_RUN, (run) => `⁦${run}⁩`);
}

/** Deep-walks content and isolates Latin runs in every `ar` value (string or string[]). */
export function isolateArabic<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => isolateArabic(item)) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value)) {
      if (key === "ar" && typeof child === "string") out[key] = isolateLatin(child);
      else if (key === "ar" && Array.isArray(child) && child.every((c) => typeof c === "string"))
        out[key] = child.map((c: string) => isolateLatin(c));
      else out[key] = isolateArabic(child);
    }
    return out as T;
  }
  return value;
}
