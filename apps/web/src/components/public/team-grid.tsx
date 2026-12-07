import Image from "next/image";
import Link from "next/link";
import { team } from "@/content/team";
import type { Locale } from "@/i18n/config";
import { fmt, getDictionary, localeHref } from "@/i18n";

/** The ten portraits, each linking to its profile. Uniform monochrome treatment; colour returns on hover/focus. */
export function TeamGrid({ locale, members = team }: { locale: Locale; members?: typeof team }) {
  const t = getDictionary(locale);
  return (
    <ul className="ps-team">
      {members.map((member) => (
        <li key={member.slug}>
          <Link
            className="ps-team-card"
            href={localeHref(locale, `/team/${member.slug}`)}
            aria-label={fmt(t.home.team.open, { name: member.name[locale] })}
          >
            <span className="ps-team-photo">
              <Image
                src={member.photo}
                alt=""
                fill
                sizes="(min-width: 80em) 15rem, (min-width: 48em) 30vw, 45vw"
              />
            </span>
            <span className="ps-team-name">{member.name[locale]}</span>
            <span className="ps-team-role">{member.role[locale]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
