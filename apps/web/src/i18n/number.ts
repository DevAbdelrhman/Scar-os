import type { Locale } from "./config";

/*
 * One rule for every displayed index, counter and step number (A1).
 * English zero-pads and isolates the label LTR: "01 / 06".
 * Arabic is read right to left, so "01" would read as "10" and "01 / 06" would start at "06":
 * there the zero is dropped and the label inherits the RTL direction, so the current number
 * sits on the right ("1 / 6"). Phone numbers, emails, coordinates and years do not use this.
 * Client-safe: imports types only.
 */
export function formatNumber(n: number, locale: Locale): string {
  return locale === "ar" ? String(n) : String(n).padStart(2, "0");
}

export function formatIndex(n: number, total: number, locale: Locale): string {
  return `${formatNumber(n, locale)} / ${formatNumber(total, locale)}`;
}

/** `dir` for an index label: an LTR isolate in English, the page's own RTL flow in Arabic. */
export function indexDir(locale: Locale): "ltr" | undefined {
  return locale === "ar" ? undefined : "ltr";
}
