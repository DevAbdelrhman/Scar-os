import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { scarDrone } from "@/content/case-studies";
import { fetchCaseStudies } from "@/content/case-studies-api";
import { divisionImageSrc } from "@/content/division-media";
import { divisions } from "@/content/divisions";
import type { Locale } from "@/i18n/config";
import { fmt, getDictionary, localeHref } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { AmbientVideo } from "../ambient-video";
import { Channels } from "../channels";
import { DivisionIndex } from "../division-index";
import { ArrowDown, ArrowExternal, ArrowForward } from "../icons";
import { LeadForm } from "../lead-form";
import { PublicShell } from "../public-shell";
import { SectionHead } from "../section-head";
import { SectionRail } from "../section-rail";
import { TeamGrid } from "../team-grid";
import { formatNumber, indexDir } from "@/i18n/number";

// Home hero (N-1): art-directed stills. Swap the sources here; nothing else changes.
// `portrait` must match the media query in styles/public/sections.css (hero block).
const HERO = {
  landscape: { src: "/images/scar/gen/hero-desktop.jpg", width: 2752, height: 1536 },
  portrait: { src: "/images/scar/gen/hero-mobile.jpg", width: 1536, height: 2752 },
  portraitMedia: "(max-width: 48em), (max-aspect-ratio: 4/5)",
  landscapeMedia: "(min-width: 48.0625em) and (min-aspect-ratio: 4/5)",
};

// The triangle built into the building, measured on each still (image pixels): its two legs
// down to the waterline, and its reflection in the water.
const SIGNAL = {
  landscape: { box: [2752, 1536], legs: "M1667 1019 L1747 404 L1817 1019", reflection: "M1671 1055 L1748 1536 L1813 1055", water: [1055, 1536] },
  portrait: { box: [1536, 2752], legs: "M610 1527 L704 733 L797 1527", reflection: "M617 1578 L710 2190 L790 1578", water: [1578, 2190] },
} as const;

function HeroSignal({ shape }: { shape: keyof typeof SIGNAL }) {
  const g = SIGNAL[shape];
  const id = `ps-reflect-${shape}`;
  return (
    <svg
      className={`ps-hero-signal ps-hero-signal--${shape}`}
      viewBox={`0 0 ${g.box[0]} ${g.box[1]}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={g.water[0]} x2="0" y2={g.water[1]}>
          <stop offset="0" stopColor="#39FF14" stopOpacity="0.9" />
          <stop offset="1" stopColor="#39FF14" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path className="ps-seam-glow" d={g.legs} />
      <path className="ps-seam" d={g.legs} pathLength={1} />
      <path className="ps-seam-reflection" d={g.reflection} stroke={`url(#${id})`} pathLength={1} />
    </svg>
  );
}

function HeroPicture({ alt }: { alt: string }) {
  const common = { alt, sizes: "100vw" };
  const {
    props: { srcSet: portrait },
  } = getImageProps({ ...common, ...HERO.portrait });
  const {
    props: { srcSet: landscape, ...img },
  } = getImageProps({ ...common, ...HERO.landscape, fetchPriority: "high" });
  return (
    <>
      {/* One preload per art-directed source; the browser fetches only the one whose media matches. */}
      <link rel="preload" as="image" imageSrcSet={portrait} imageSizes="100vw" media={HERO.portraitMedia} fetchPriority="high" />
      <link rel="preload" as="image" imageSrcSet={landscape} imageSizes="100vw" media={HERO.landscapeMedia} fetchPriority="high" />
      <picture className="ps-hero-picture">
        <source media={HERO.portraitMedia} srcSet={portrait} sizes="100vw" />
        {/* eslint-disable-next-line jsx-a11y/alt-text -- alt comes from getImageProps */}
        <img {...img} srcSet={landscape} className="ps-hero-img" decoding="async" />
      </picture>
    </>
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
      <section data-surface="dark" className="ps-hero" aria-labelledby="hero-title">
        <div className="ps-hero-media">
          <HeroPicture alt={h.hero.imageAlt} />
          {/* Lights last: the triangle in the building is traced in green, then its reflection. */}
          <HeroSignal shape="landscape" />
          <HeroSignal shape="portrait" />
          <div className="ps-hero-shade" />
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
      <section id="facts" data-surface="dark" className="ps-facts" aria-label={h.facts.label}>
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

      <SectionRail locale={locale} label={t.a11y.sections} items={rail} />

      {/* ---------- 01 About ---------- */}
      <section id="about" data-surface="dark" className="ps-section ps-about" aria-labelledby="about-title">
        <div className="ps-container ps-about-grid">
          <div className="ps-about-copy">
            <SectionHead locale={locale} index={1} total={total} name={h.sections.about} title={h.about.heading} id="about-title" />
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
      <section id="services" data-surface="light" className="ps-section ps-light" aria-labelledby="services-title">
        <div className="ps-container">
          <SectionHead locale={locale}
            index={2}
            total={total}
            name={h.sections.services}
            title={h.services.heading}
            lead={h.services.lead}
            id="services-title"
            className="ps-shead--split"
          />
          <ol className="ps-services">
            {divisions.map((d, i) => (
              <li key={d.slug}>
                <span className="ps-services-num ps-mono" dir={indexDir(locale)} aria-hidden="true">
                  {formatNumber(i + 1, locale)}
                </span>
                <h3 className="ps-services-title">
                  <Link className="ps-services-link" href={`${href("/contact")}?service=${d.slug}#form`}>
                    {d.service.title[locale]}
                  </Link>
                </h3>
                <p>{d.service.line[locale]}</p>
                <ArrowForward className="ps-services-arrow" />
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- 03 Divisions: who delivers it ---------- */}
      <section id="divisions" data-surface="dark" className="ps-section" aria-labelledby="divisions-title">
        <div className="ps-container">
          <SectionHead locale={locale}
            index={3}
            total={total}
            name={h.sections.divisions}
            title={h.divisions.heading}
            lead={h.divisions.lead}
            id="divisions-title"
            className="ps-shead--split"
          />
          <DivisionIndex
            locale={locale}
            items={divisions.map((d) => {
              const src = divisionImageSrc(d);
              return {
                slug: d.slug,
                name: d.name,
                line: d.unit[locale],
                href: href(`/divisions#${d.slug}`),
                label: fmt(h.divisions.open, { name: d.name }),
                image: src ? { src, alt: d.image.alt[locale] } : null,
              };
            })}
          />
        </div>
      </section>

      {/* ---------- 04 Selected work: SCAR Drone featured ---------- */}
      <section id="work" data-surface="dark" className="ps-section ps-work" aria-labelledby="work-title">
        <div className="ps-container">
          <SectionHead locale={locale} index={4} total={total} name={h.sections.work} title={h.work.heading} lead={h.work.lead} id="work-title" className="ps-shead--split" />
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
      <section id="team" data-surface="dark" className="ps-section ps-team-section" aria-labelledby="team-title">
        <div className="ps-container">
          <SectionHead locale={locale} index={5} total={total} name={h.sections.team} title={h.team.heading} lead={h.team.lead} id="team-title" className="ps-shead--split" />
          <TeamGrid locale={locale} />
        </div>
      </section>

      {/* ---------- 06 Contact ---------- */}
      <section id="contact" data-surface="light" className="ps-section ps-light ps-contact" aria-labelledby="contact-title">
        <div className="ps-container ps-contact-grid">
          <div className="ps-contact-intro">
            <SectionHead locale={locale} index={6} total={total} name={h.sections.contact} title={h.contact.heading} lead={h.contact.lead} id="contact-title" />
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
