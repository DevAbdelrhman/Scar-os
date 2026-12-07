import Link from "next/link";
import { getStaticCase } from "@/content/case-studies";
import { divisionImageSrc } from "@/content/division-media";
import { divisions } from "@/content/divisions";
import type { Locale } from "@/i18n/config";
import { fmt, getDictionary, localeHref } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { DivisionVisual } from "../division-index";
import { ArrowForward } from "../icons";
import { CtaBand, PageIntro } from "../page-parts";
import { PublicShell } from "../public-shell";
import { SectionRail } from "../section-rail";
import { formatIndex, formatNumber, indexDir } from "@/i18n/number";

export function divisionsMetadata(locale: Locale) {
  const t = getDictionary(locale);
  return pageMetadata({ locale, path: "/divisions", title: t.meta.divisions.title, description: t.meta.divisions.description });
}

export function DivisionsPage({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const d = t.divisionsPage;
  const href = (path: string) => localeHref(locale, path);

  return (
    <PublicShell locale={locale}>
      <PageIntro title={d.title} lead={d.lead} />
      <SectionRail locale={locale} label={d.index} items={divisions.map((x) => ({ id: x.slug, name: x.name }))} />

      {/* Overview: all eight at a glance before the long blocks (N-6). */}
      <div data-surface="light" className="ps-light ps-jump-band">
        <nav className="ps-container ps-jump" aria-label={d.index}>
          <ol>
            {divisions.map((division, i) => (
              <li key={division.slug}>
                <a href={`#${division.slug}`}>
                  <span className="ps-jump-num ps-mono" dir={indexDir(locale)}>
                    {formatNumber(i + 1, locale)}
                  </span>
                  <span className="ps-jump-name" lang="en">
                    {division.name}
                  </span>
                  <span className="ps-jump-line">{division.service.title[locale]}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>

      <div className="ps-container ps-divisions">
        {divisions.map((division, i) => (
          <article key={division.slug} id={division.slug} data-surface={i % 2 ? "light" : "dark"} className={`ps-division${i % 2 ? " ps-light ps-division--light" : ""}`} aria-labelledby={`${division.slug}-title`}>
            <figure className="ps-division-media">
              <DivisionVisual
                name={division.name}
                image={(() => {
                  const src = divisionImageSrc(division);
                  return src ? { src, alt: division.image.alt[locale] } : null;
                })()}
                sizes="(min-width: 80em) 80rem, 100vw"
                eager={i === 0}
              />
            </figure>
            <header className="ps-division-head">
              <p className="ps-index">
                <span className="ps-index-num" dir={indexDir(locale)}>
                  {formatIndex(i + 1, divisions.length, locale)}
                </span>
              </p>
              <h2 id={`${division.slug}-title`} className="ps-division-name" lang="en">
                {division.name}
              </h2>
              <p className="ps-lead">{division.unit[locale]}</p>
            </header>
            <div className="ps-division-body">
              <div>
                <h3 className="ps-division-label">{d.deliver}</h3>
                <p className="ps-division-service">
                  <strong>{division.service.title[locale]}.</strong> {division.service.line[locale]}
                </p>
                <ul className="ps-capabilities">
                  {division.capabilities[locale].map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
              <div className="ps-division-actions">
                {division.work?.length ? (
                  <div>
                    <h3 className="ps-division-label">{d.work}</h3>
                    <ul>
                      {division.work.map((slug) => {
                        const c = getStaticCase(slug);
                        return c ? (
                          <li key={slug}>
                            <Link className="ps-link" href={href(`/projects/${slug}`)}>
                              {c.title}
                              <ArrowForward />
                            </Link>
                          </li>
                        ) : null;
                      })}
                    </ul>
                  </div>
                ) : null}
                <Link className="ps-btn" href={`${href("/contact")}?service=${division.slug}#form`}>
                  {fmt(d.discuss, { name: division.name })}
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>

      <CtaBand locale={locale} heading={d.cta} />
    </PublicShell>
  );
}
