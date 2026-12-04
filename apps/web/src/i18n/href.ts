import type { Locale } from "./config";

/** Localize an internal path: "/about" → "/ar/about" in Arabic; "/" → "/ar". Hash and query are kept. */
export function localeHref(locale: Locale, path: string): string {
  if (locale === "en") return path;
  if (path === "/" || path === "") return "/ar";
  if (path.startsWith("#") || path.startsWith("?")) return `/ar${path}`;
  return `/ar${path}`;
}

/** Strip the locale prefix from a pathname: "/ar/about" → "/about", "/ar" → "/". */
export function basePath(pathname: string): string {
  if (pathname === "/ar") return "/";
  if (pathname.startsWith("/ar/")) return pathname.slice(3);
  return pathname || "/";
}

export function localeFromPath(pathname: string): Locale {
  return pathname === "/ar" || pathname.startsWith("/ar/") ? "ar" : "en";
}

/** The same page in the other language. */
export function counterpartHref(pathname: string): string {
  const locale = localeFromPath(pathname);
  const path = basePath(pathname);
  return localeHref(locale === "en" ? "ar" : "en", path);
}
