// Company facts and contact channels (owner decision 2, 03-DECISIONS.md).
// Copied exactly from the SCAR Drone site: D:/Projects/scar-drone/content/company.json + recognition.json.
// A channel flagged `pending` is a placeholder there: it renders exactly as designed but inert (no href,
// aria-disabled), the same behaviour as scar-drone's ChannelAnchor. Writing the real value and removing
// `pending` turns it into a working link.
import { isolateArabic, isolateLatin } from "@/i18n/config";
import type { Locale, Localized } from "@/i18n/config";
import type { PlatformId } from "./team";

export const company = {
  name: "SCAR GROUP",
  city: { en: "Assiut, Egypt", ar: "أسيوط، مصر" } satisfies Localized,
  coordinates: { en: "N 27.18° E 31.18°", ar: isolateLatin("27.18° شمالًا، 31.18° شرقًا") } as Localized,
  droneSite: { en: "https://scar-drone.vercel.app/en", ar: "https://scar-drone.vercel.app/ar" } satisfies Localized,
};

type Channel = { id: PlatformId; value: string; pending?: boolean };

/** Same order as scar-drone's platform registry. */
export const companyChannels: Channel[] = [
  { id: "website", value: "https://scar-group.com", pending: true },
  { id: "linkedin", value: "https://www.linkedin.com/company/scar-group", pending: true },
  { id: "github", value: "scar-group", pending: true },
  { id: "whatsapp", value: "201099258188" },
  { id: "email", value: "hello@scar-group.com", pending: true },
  { id: "phone", value: "201099258188" },
  { id: "facebook", value: "https://www.facebook.com/scargroup", pending: true },
  { id: "instagram", value: "scar.group", pending: true },
  { id: "x", value: "scargroup", pending: true },
  { id: "tiktok", value: "scar.group", pending: true },
];

export const platformLabel: Record<PlatformId, Localized> = {
  portfolio: { en: "Portfolio", ar: "معرض الأعمال" },
  website: { en: "Website", ar: "الموقع الإلكتروني" },
  linkedin: { en: "LinkedIn", ar: "LinkedIn" },
  github: { en: "GitHub", ar: "GitHub" },
  behance: { en: "Behance", ar: "Behance" },
  tryhackme: { en: "TryHackMe", ar: "TryHackMe" },
  whatsapp: { en: "WhatsApp", ar: "واتساب" },
  email: { en: "Email", ar: "البريد الإلكتروني" },
  phone: { en: "Phone", ar: "الهاتف" },
  facebook: { en: "Facebook", ar: "Facebook" },
  instagram: { en: "Instagram", ar: "Instagram" },
  x: { en: "X", ar: "X" },
  tiktok: { en: "TikTok", ar: "TikTok" },
};

const digits = (v: string) => v.replace(/\D/g, "");
const handle = (base: string) => (v: string) => (/^https?:\/\//.test(v) ? v : `${base}${v.replace(/^@/, "")}`);

const hrefBuilders: Record<PlatformId, (v: string) => string> = {
  portfolio: (v) => v,
  website: (v) => v,
  linkedin: (v) => v,
  github: handle("https://github.com/"),
  behance: handle("https://www.behance.net/"),
  tryhackme: (v) => v,
  whatsapp: (v) => `https://wa.me/${digits(v)}`,
  email: (v) => `mailto:${v}`,
  phone: (v) => `tel:+${digits(v)}`,
  facebook: (v) => v,
  instagram: handle("https://www.instagram.com/"),
  x: handle("https://x.com/"),
  tiktok: handle("https://www.tiktok.com/@"),
};

export type ResolvedLink = {
  id: PlatformId;
  label: string;
  href: string;
  value: string;
  external: boolean;
  pending: boolean;
};

export function resolveLink(id: PlatformId, value: string, locale: Locale, pending = false): ResolvedLink {
  return {
    id,
    label: platformLabel[id][locale],
    href: hrefBuilders[id](value),
    value,
    external: id !== "email" && id !== "phone",
    pending,
  };
}

export function resolvedCompanyChannels(locale: Locale): ResolvedLink[] {
  return companyChannels.map((c) => resolveLink(c.id, c.value, locale, c.pending));
}

/** Egypt mobile → "+20 109 925 8188". */
export function formatPhone(value: string): string {
  const d = digits(value);
  return d.startsWith("20") && d.length === 12 ? `+20 ${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8)}` : `+${d}`;
}

/** Real, published facts only (decision 5). Hackathon wording from scar-drone recognition.json. */
const rawRecognition = {
  title: "TechHackathon",
  organiser: { en: "Athar", ar: "أثر" } satisfies Localized,
  place: { en: "Assiut University", ar: "جامعة أسيوط" } satisfies Localized,
  date: { en: "October 2026", ar: "أكتوبر 2026" } satisfies Localized,
  result: { en: "One of three winning teams", ar: "ضمن الفرق الثلاثة الفائزة" } satisfies Localized,
  description: {
    en: "Three days at Assiut University. We pitched SCAR to the judges in five minutes, answered their follow-up questions, and on the final day SCAR was announced among the winners.",
    ar: "ثلاثة أيام في جامعة أسيوط. عرضنا SCAR على لجنة التحكيم في خمس دقائق، ثم أجبنا عن أسئلتهم اللاحقة، وفي اليوم الأخير أُعلن SCAR ضمن الفرق الفائزة.",
  } satisfies Localized,
  facts: [
    { label: { en: "Duration", ar: "المدة" }, value: { en: "3 days", ar: "3 أيام" } },
    { label: { en: "Pitch", ar: "العرض" }, value: { en: "5 minutes", ar: "5 دقائق" } },
    { label: { en: "Prize", ar: "الجائزة" }, value: { en: "EGP 10,000", ar: "10,000 جنيه" } },
  ] satisfies { label: Localized; value: Localized }[],
};
export const recognition = isolateArabic(rawRecognition);
