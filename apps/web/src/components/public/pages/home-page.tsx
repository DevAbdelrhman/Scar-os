import Image from "next/image";
import Link from "next/link";
import { scarDrone } from "@/content/case-studies";
import { fetchCaseStudies } from "@/content/case-studies-api";
import { divisions } from "@/content/divisions";
import type { Locale } from "@/i18n/config";
import { fmt, getDictionary, localeHref } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { AmbientVideo } from "../ambient-video";
import { Channels } from "../channels";
import { ArrowDown, ArrowExternal, ArrowForward, Triangle } from "../icons";
import { LeadForm } from "../lead-form";
import { PublicShell } from "../public-shell";
import { SectionHead } from "../section-head";
import { SectionRail } from "../section-rail";
import { TeamGrid } from "../team-grid";

// Home hero source: swap this one object for a future high-res still (or add `video`) — nothing else changes.
const HERO = { src: "/images/scar/concrete-building.png", width: 1264, height: 848 };

function HeroSignal({ align, className }: { align: string; className: string }) {
  return (
    <svg className={className} viewBox="0 0 1264 848" preserveAspectRatio={`${align} slice`} aria-hidden="true">
      <defs>
        <linearGradient id={`ps-reflect-${align}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#39FF14" stopOpacity="0.85" />
          <stop offset="1" stopColor="#39FF14" stopOpacity="0" />
        </linearGradient>
      </defs>
      <line className="ps-seam-glow" x1="1005.5" y1="197" x2="1005.5" y2="381" />
      <line className="ps-seam" x1="1005.5" y1="197" x2="1005.5" y2="381" pathLength={1} />
      <line className="ps-seam-reflection" x1="999" y1="540" x2="999" y2="700" stroke={`url(#ps-reflect-${align})`} pathLength={1} />
    </svg>
  );
}

export function homeMetadata(locale: Locale) {
  const t = getDictionary(locale);
  return pageMetadata({ locale, path: "/", description: t.meta.defaultDescription });
}

export async function HomePage({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const h = t.home;
  const href = (path: string) => localeHref(locale, path);
  const apiCases = await fetchCaseStudies(locale);
  const total = 6;
  const rail = [
    { id: "about", name: h.sections.about },
    { id: "services", name: h.sections.services },
    { id: "divisions", name: h.sections.divisions },
    { id: "work", name: h.sections.work },
    { id: "team", name: h.sections.team },
    { id: "contact", name: h.sections.contact },
  ];

  return (
    <PublicShell locale={locale}>
      {/* ---------- Hero ---------- */}
      <section className="ps-hero" aria-labelledby="hero-title">
        <div className="ps-hero-media">
          <Image
            className="ps-hero-img"
            src={HERO.src}
            alt={h.hero.imageAlt}
            fill
            preload
            fetchPriority="high"
            sizes="100vw"
          />
          {/* The signal: a seam of green light drawn into the building's slit, and its reflection.
              Two copies match the image crop (centre on wide screens, right edge on portrait). */}
          <HeroSignal align="xMidYMid" className="ps-hero-signal ps-hero-signal--wide" />
          <HeroSignal align="xMaxYMid" className="ps-hero-signal ps-hero-signal--narrow" />
          <div className="ps-hero-grade" />
          <div className="ps-grain" />
        </div>
        <div className="ps-container ps-hero-content">
          <h1 id="hero-title" className="ps-display ps-hero-title">
            {h.hero.lines.map((line, i) => (
              <span className="ps-hero-line" key={line} style={{ "--i": i } as React.CSSProperties}>
                <span>{line}</span>
              </span>
            ))}
          </h1>
          <div className="ps-hero-foot">
            <p className="ps-lead ps-hero-lead">{h.hero.lead}</p>
            <div className="ps-actions">
              <Link className="ps-btn ps-btn--signal" href={href("/contact")}>
                {t.cta.start}
              </Link>
              <Link className="ps-link" href={href("/divisions")}>
                {t.cta.divisions}
                <ArrowForward />
              </Link>
            </div>
          </div>
        </div>
        <a className="ps-hero-scroll" href="#facts" aria-label={h.hero.scroll}>
          <ArrowDown />
        </a>
      </section>

      {/* ---------- Facts (trust strip: real facts only) ---------- */}
      <section id="facts" className="ps-facts" aria-label={h.facts.label}>
        <ul className="ps-container ps-facts-list">
          {h.facts.items.map((fact) => (
            <li key={fact.value}>
              <span className="ps-facts-value" lang={/^[\x20-\x7E]+$/.test(fact.value) ? "en" : undefined}>
                {fact.value}
              </span>
              <span className="ps-facts-label">{fact.label}</span>
            </li>
          ))}
        </ul>
      </section>

      <SectionRail label={t.a11y.sections} items={rail} />

      {/* ---------- 01 About ---------- */}
      <section id="about" className="ps-section ps-about" aria-labelledby="about-title">
        <div className="ps-container ps-about-grid">
          <div className="ps-about-copy">
            <SectionHead index={1} total={total} name={h.sections.about} title={h.about.heading} id="about-title" />
            <p className="ps-about-body">{h.about.body}</p>
            <Link className="ps-link" href={href("/about")}>
              {h.about.link}
              <ArrowForward />
            </Link>
          </div>
          <figure className="ps-about-figure">
            <Image
              src="/images/scar/concrete-atrium.png"
              alt={h.about.imageAlt}
              fill
              sizes="(min-width: 64em) 40vw, 100vw"
            />
          </figure>
        </div>
      </section>

      {/* ---------- 02 Services: what you get ---------- */}
      <section id="services" className="ps-section ps-light" aria-labelledby="services-title">
        <div className="ps-container">
          <SectionHead
            index={2}
            total={total}
            name={h.sections.services}
            title={h.services.heading}
            lead={h.services.lead}
            id="services-title"
            className="ps-shead--split"
          />
          <ul className="ps-services">
            {divisions.map((d) => (
              <li key={d.slug}>
                <h3 className="ps-services-title">{d.service.title[locale]}</h3>
                <p>{d.service.line[locale]}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- 03 Divisions: who delivers it ---------- */}
      <section id="divisions" className="ps-section" aria-labelledby="divisions-title">
        <div className="ps-container">
          <SectionHead
            index={3}
            total={total}
            name={h.sections.divisions}
            title={h.divisions.heading}
            lead={h.divisions.lead}
            id="divisions-title"
            className="ps-shead--split"
          />
          <ul className="ps-units">
            {divisions.map((d) => (
              <li key={d.slug}>
                <Link className="ps-unit" href={href(`/divisions#${d.slug}`)} aria-label={fmt(h.divisions.open, { name: d.name })}>
                  <Triangle className="ps-unit-marker" />
                  <span className="ps-unit-name" lang="en">
                    {d.name}
                  </span>
                  <span className="ps-unit-line">{d.unit[locale]}</span>
                  <ArrowForward className="ps-unit-arrow" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- 04 Selected work: SCAR Drone featured ---------- */}
      <section id="work" className="ps-section ps-work" aria-labelledby="work-title">
        <div className="ps-container">
          <SectionHead index={4} total={total} name={h.sections.work} title={h.work.heading} lead={h.work.lead} id="work-title" className="ps-shead--split" />
        </div>
        <article className="ps-feature" aria-labelledby="feature-title">
          <div className="ps-feature-media">
            <AmbientVideo
              className="ps-feature-video"
              webm={scarDrone.media.video.webm}
              mp4={scarDrone.media.video.mp4}
              poster={scarDrone.media.poster}
              label={t.caseStudy.videoLabel}
            />
            <div className="ps-feature-shade" />
          </div>
          <div className="ps-container ps-feature-body">
            <div>
              <h3 id="feature-title" className="ps-feature-title">
                {h.work.featureTitle}
              </h3>
              <p className="ps-lead">{scarDrone.summary[locale]}</p>
            </div>
            <div className="ps-feature-side">
              <dl className="ps-facts-dl">
                <div>
                  <dt>{t.projectsPage.divisions}</dt>
                  <dd lang="en">{scarDrone.divisions.join(" + ")}</dd>
                </div>
                <div>
                  <dt>{t.projectsPage.year}</dt>
                  <dd className="ps-mono">{scarDrone.year}</dd>
                </div>
                <div>
                  <dt>{t.projectsPage.status}</dt>
                  <dd>{scarDrone.stage[locale]}</dd>
                </div>
              </dl>
              <div className="ps-actions">
                <Link className="ps-btn ps-btn--signal" href={href("/projects/scar-drone")}>
                  {t.cta.readCase}
                  <ArrowForward />
                </Link>
                <a className="ps-link" href={scarDrone.site[locale]} target="_blank" rel="noopener">
                  {t.cta.visitDrone}
                  <ArrowExternal />
                  <span className="ps-sr-only"> ({t.a11y.newTab})</span>
                </a>
              </div>
            </div>
          </div>
        </article>
        {apiCases.length ? (
          <div className="ps-container ps-more-work">
            <h3 className="ps-more-title">{h.work.more}</h3>
            <ul className="ps-rows">
              {apiCases.slice(0, 4).map((c) => (
                <li key={c.slug}>
                  <Link className="ps-row" href={href(`/projects/${c.slug}`)}>
                    <span className="ps-row-title">{c.title}</span>
                    <span className="ps-row-line">{c.summary}</span>
                    <ArrowForward className="ps-row-arrow" />
                  </Link>
                </li>
              ))}
            </ul>
            <Link className="ps-link" href={href("/projects")}>
              {h.work.all}
              <ArrowForward />
            </Link>
          </div>
        ) : null}
      </section>

      {/* ---------- 05 Team ---------- */}
      <section id="team" className="ps-section ps-team-section" aria-labelledby="team-title">
        <div className="ps-container">
          <SectionHead index={5} total={total} name={h.sections.team} title={h.team.heading} lead={h.team.lead} id="team-title" className="ps-shead--split" />
          <TeamGrid locale={locale} />
        </div>
      </section>

      {/* ---------- 06 Contact ---------- */}
      <section id="contact" className="ps-section ps-light ps-contact" aria-labelledby="contact-title">
        <div className="ps-container ps-contact-grid">
          <div className="ps-contact-intro">
            <SectionHead index={6} total={total} name={h.sections.contact} title={h.contact.heading} lead={h.contact.lead} id="contact-title" />
            <Channels locale={locale} variant="compact" />
            <p className="ps-contact-careers">
              {h.contact.careers}{" "}
              <Link className="ps-inline-link" href={href("/careers")}>
                {h.contact.careersLink}
              </Link>
            </p>
          </div>
          <LeadForm
            locale={locale}
            t={t.forms}
            divisions={divisions.map((d) => ({ slug: d.slug, name: d.name }))}
            idPrefix="home-lead"
            privacyHref={href("/privacy")}
          />
        </div>
      </section>
    </PublicShell>
  );
}
