import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { resolveLink } from "@/content/company";
import { getMember, team, type PlatformId } from "@/content/team";
import type { Locale } from "@/i18n/config";
import { fmt, getDictionary, localeHref } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { ArrowBack, ArrowExternal, ArrowForward, PlatformIcon } from "../icons";
import { PublicShell } from "../public-shell";
import { formatIndex, indexDir } from "@/i18n/number";

export function teamMemberMetadata(locale: Locale, slug: string): Metadata {
  const member = getMember(slug);
  const t = getDictionary(locale);
  if (!member) return { title: t.meta.notFound.title, robots: { index: false } };
  return pageMetadata({
    locale,
    path: `/team/${slug}`,
    title: member.name[locale],
    description: fmt(t.meta.teamMember.description, {
      name: member.name[locale],
      role: member.role[locale],
      tagline: member.tagline[locale],
    }),
    image: { url: member.photo, width: 1200, height: 1200, alt: member.name[locale] },
  });
}

export function TeamMemberPage({ locale, slug }: { locale: Locale; slug: string }) {
  const member = getMember(slug);
  if (!member) notFound();
  const t = getDictionary(locale);
  const s = t.teamPage.sections;
  const href = (path: string) => localeHref(locale, path);
  const index = team.findIndex((m) => m.slug === slug);
  const next = team[(index + 1) % team.length];
  const links = [
    ...(Object.entries(member.links) as [PlatformId, string][]).map(([id, value]) => resolveLink(id, value, locale)),
    ...member.customLinks.map((c) => ({ ...resolveLink("whatsapp", c.url, locale), href: c.url, label: c.label[locale] })),
  ];

  return (
    <PublicShell locale={locale} closing>
      <section data-surface="dark" className="ps-profile-hero" aria-labelledby="member-name">
        <div className="ps-container ps-profile-grid">
          <div className="ps-profile-aside">
            <figure className="ps-profile-photo">
              <Image src={member.photo} alt={member.name[locale]} fill preload sizes="(min-width: 64em) 36vw, 100vw" />
            </figure>
          </div>
          <div className="ps-profile-main">
            <div className="ps-profile-head">
              <Link className="ps-back" href={`${href("/about")}#team`}>
                <ArrowBack />
                {t.teamPage.all}
              </Link>
              <p className="ps-index">
                <span className="ps-index-num" dir={indexDir(locale)}>
                  {formatIndex(index + 1, team.length, locale)}
                </span>
              </p>
              <h1 id="member-name" className="ps-h1 ps-profile-name">
                {member.name[locale]}
              </h1>
              <p className="ps-profile-role">{member.role[locale]}</p>
              <p className="ps-lead">{member.tagline[locale]}</p>
              {member.contactFor ? (
                <p className="ps-profile-ask">
                  <span className="ps-muted">{t.teamPage.askAbout}</span> {member.contactFor[locale]}
                </p>
              ) : null}
            </div>
            <div className="ps-profile-body ps-light">
              <div className="ps-profile-block">
                <h2 className="ps-profile-label">{s.focus}</h2>
                <ul className="ps-chips">
                  {member.focus.map((f) => (
                    <li key={f.en}>{f[locale]}</li>
                  ))}
                </ul>
              </div>
              <div className="ps-profile-block">
                <h2 className="ps-profile-label">{s.background}</h2>
                <p className="ps-profile-text">{member.background[locale]}</p>
              </div>
              <div className="ps-profile-block">
                <h2 className="ps-profile-label">{s.role}</h2>
                <p className="ps-profile-text">{member.contribution[locale]}</p>
              </div>
              {member.toolkit.length ? (
                <div className="ps-profile-block">
                  <h2 className="ps-profile-label">{s.toolkit}</h2>
                  <ul className="ps-chips ps-chips--mono" lang="en" dir="ltr">
                    {member.toolkit.map((tool) => (
                      <li key={tool}>{tool}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {member.highlights.length ? (
                <div className="ps-profile-block">
                  <h2 className="ps-profile-label">{s.highlights}</h2>
                  <ul className="ps-highlights">
                    {member.highlights.map((h) => (
                      <li key={h.title.en}>
                        <h3 className="ps-highlight-title" lang="en">
                          {h.title[locale]}
                        </h3>
                        <p>{h.description[locale]}</p>
                        {h.url ? (
                          <a className="ps-link" href={h.url} target="_blank" rel="noopener noreferrer">
                            {t.teamPage.visit}
                            <ArrowExternal />
                            <span className="ps-sr-only"> ({t.a11y.newTab})</span>
                          </a>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {links.length ? (
                <div className="ps-profile-block">
                  <h2 className="ps-profile-label">{s.links}</h2>
                  <ul className="ps-profile-links" aria-label={fmt(t.teamPage.linksLabel, { name: member.name[locale] })}>
                    {links.map((link) => (
                      <li key={link.href}>
                        <a href={link.href} {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                          <PlatformIcon id={link.id} />
                          <span>{link.label}</span>
                          {link.external ? <ArrowExternal className="ps-channel-ext" /> : null}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <nav className="ps-next" aria-label={t.teamPage.next}>
        <Link className="ps-next-link ps-container" href={href(`/team/${next.slug}`)}>
          <span className="ps-muted">{t.teamPage.next}</span>
          <span className="ps-next-name">{next.name[locale]}</span>
          <ArrowForward className="ps-next-arrow" />
        </Link>
      </nav>
    </PublicShell>
  );
}
