import Image from "next/image";
import Link from "next/link";
import { staticCaseStudies } from "@/content/case-studies";
import { fetchCaseStudies } from "@/content/case-studies-api";
import type { Locale } from "@/i18n/config";
import { getDictionary, localeHref } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { ArrowForward } from "../icons";
import { CtaBand, PageIntro } from "../page-parts";
import { PublicShell } from "../public-shell";

export function projectsMetadata(locale: Locale) {
  const t = getDictionary(locale);
  return pageMetadata({ locale, path: "/projects", title: t.meta.projects.title, description: t.meta.projects.description });
}

export async function ProjectsPage({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const p = t.projectsPage;
  const href = (path: string) => localeHref(locale, path);
  const apiCases = await fetchCaseStudies(locale);

  return (
    <PublicShell locale={locale}>
      <PageIntro title={p.title} lead={p.lead} />

      <section data-surface="dark" className="ps-section ps-section--tight-top" aria-label={t.nav.projects}>
        <div className="ps-container">
          <ul className="ps-cases">
            {staticCaseStudies.map((c, i) => (
              <li key={c.slug}>
                <Link className="ps-case" href={href(`/projects/${c.slug}`)}>
                  <span className="ps-case-media">
                    <Image src={c.media.detail} alt={c.media.detailAlt[locale]} fill sizes="(min-width: 64em) 60vw, 100vw" preload={i === 0} />
                  </span>
                  <span className="ps-case-body">
                    <span className="ps-case-kicker">{p.caseStudy}</span>
                    <span className="ps-case-title">{c.title}</span>
                    <span className="ps-case-tagline">{c.tagline[locale]}</span>
                    <span className="ps-case-summary">{c.summary[locale]}</span>
                    <span className="ps-case-meta">
                      <span lang="en">{c.divisions.join(" + ")}</span>
                      <span className="ps-mono">{c.year}</span>
                    </span>
                    <span className="ps-link ps-case-cta">
                      {t.cta.readCase}
                      <ArrowForward />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          {apiCases.length ? (
            <div className="ps-more-work ps-more-work--flush">
              <h2 className="ps-more-title">{p.more}</h2>
              <ul className="ps-rows">
                {apiCases.map((c) => (
                  <li key={c.slug}>
                    <Link className="ps-row" href={href(`/projects/${c.slug}`)}>
                      <span className="ps-row-title">{c.title}</span>
                      <span className="ps-row-line">{c.summary}</span>
                      <ArrowForward className="ps-row-arrow" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </section>

      <CtaBand locale={locale} heading={p.nextHeading} line={p.nextLine} light />
    </PublicShell>
  );
}
