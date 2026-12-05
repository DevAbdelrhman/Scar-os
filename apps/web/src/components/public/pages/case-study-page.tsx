import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStaticCase, type StaticCaseStudy } from "@/content/case-studies";
import { type ApiCaseStudy, fetchCaseStudy } from "@/content/case-studies-api";
import { recognition } from "@/content/company";
import type { Locale } from "@/i18n/config";
import { fmt, getDictionary, localeHref } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { AmbientVideo } from "../ambient-video";
import { ArrowBack, ArrowExternal, ArrowForward, Triangle } from "../icons";
import { PublicShell } from "../public-shell";
import { SectionHead } from "../section-head";
import { SectionRail } from "../section-rail";
import { TeamGrid } from "../team-grid";
import { formatNumber, indexDir } from "@/i18n/number";


export async function caseStudyMetadata(locale: Locale, slug: string): Promise<Metadata> {
  const local = getStaticCase(slug);
  if (local) {
    return pageMetadata({
      locale,
      path: `/projects/${slug}`,
      title: `${local.title} — ${local.tagline[locale]}`,
      description: local.summary[locale],
      image: { url: local.media.image, width: 1920, height: 1080, alt: local.media.imageAlt[locale] },
    });
  }
  const remote = await fetchCaseStudy(locale, slug);
  if (!remote) return { title: getDictionary(locale).meta.notFound.title, robots: { index: false } };
  return pageMetadata({ locale, path: `/projects/${slug}`, title: remote.title, description: remote.summary });
}

export async function CaseStudyPage({ locale, slug }: { locale: Locale; slug: string }) {
  const local = getStaticCase(slug);
  if (local) return <StaticCase locale={locale} c={local} />;
  const remote = await fetchCaseStudy(locale, slug);
  if (!remote) notFound();
  return <ApiCase locale={locale} c={remote} />;
}

function StaticCase({ locale, c }: { locale: Locale; c: StaticCaseStudy }) {
  const t = getDictionary(locale);
  const s = t.caseStudy.sections;
  const href = (path: string) => localeHref(locale, path);
  const total = 7;
  const rail = [
    { id: "problem", name: s.problem },
    { id: "solution", name: s.solution },
    { id: "agents", name: s.agents },
    { id: "mission", name: s.mission },
    { id: "trust", name: s.trust },
    { id: "status", name: s.status },
    { id: "team", name: s.team },
  ];
  const done = c.status.components.filter((x) => x.done).length;

  return (
    <PublicShell locale={locale}>
      <section data-surface="dark" className="ps-case-hero" aria-labelledby="case-title">
        <div className="ps-case-hero-media">
          <AmbientVideo
            className="ps-case-hero-video"
            webm={c.media.video.webm}
            mp4={c.media.video.mp4}
            poster={c.media.poster}
            label={t.caseStudy.videoLabel}
          />
          <div className="ps-case-hero-shade" />
        </div>
        <div className="ps-container ps-case-hero-content">
          <Link className="ps-back" href={href("/projects")}>
            <ArrowBack />
            {t.caseStudy.back}
          </Link>
          <h1 id="case-title" className="ps-display">
            {c.title}
          </h1>
          <p className="ps-case-hero-tagline">{c.tagline[locale]}</p>
        </div>
      </section>

      <section data-surface="dark" className="ps-section ps-section--tight-top" aria-label={t.caseStudy.facts}>
        <div className="ps-container ps-case-intro">
          <p className="ps-case-statement">{c.summary[locale]}</p>
          <aside className="ps-case-facts" aria-label={t.caseStudy.facts}>
            <dl className="ps-facts-dl">
              <div>
                <dt>{t.projectsPage.client}</dt>
                <dd>{t.projectsPage.inHouse}</dd>
              </div>
              <div>
                <dt>{t.projectsPage.divisions}</dt>
                <dd lang="en">{c.divisions.join(" + ")}</dd>
              </div>
              <div>
                <dt>{t.projectsPage.year}</dt>
                <dd className="ps-mono">{c.year}</dd>
              </div>
              <div>
                <dt>{t.projectsPage.status}</dt>
                <dd>{c.stage[locale]}</dd>
              </div>
              <div>
                <dt>{t.caseStudy.recognition}</dt>
                <dd>
                  <span lang="en">{recognition.title}</span>: {recognition.result[locale]}{locale === "ar" ? "، " : ", "}{recognition.date[locale]}
                </dd>
              </div>
            </dl>
            <a className="ps-link" href={c.site[locale]} target="_blank" rel="noopener">
              {t.cta.visitDrone}
              <ArrowExternal />
              <span className="ps-sr-only"> ({t.a11y.newTab})</span>
            </a>
          </aside>
        </div>
      </section>

      <SectionRail locale={locale} label={t.a11y.sections} items={rail} />

      <section id="problem" data-surface="light" className="ps-section ps-light" aria-labelledby="problem-title">
        <div className="ps-container">
          <SectionHead locale={locale} index={1} total={total} name={s.problem} title={c.problem.heading[locale]} lead={c.problem.lead[locale]} id="problem-title" className="ps-shead--split" />
          <ul className="ps-triad">
            {c.problem.items.map((item) => (
              <li key={item.title.en}>
                <h3 className="ps-h3">{item.title[locale]}</h3>
                <p>{item.line[locale]}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="solution" data-surface="dark" className="ps-section" aria-labelledby="solution-title">
        <div className="ps-container ps-solution">
          <div>
            <SectionHead locale={locale} index={2} total={total} name={s.solution} title={c.solution.heading[locale]} id="solution-title" />
            <ul className="ps-stack">
              {c.solution.items.map((item) => (
                <li key={item.title.en}>
                  <h3 className="ps-stack-title">{item.title[locale]}</h3>
                  <p>{item.line[locale]}</p>
                </li>
              ))}
            </ul>
          </div>
          <figure className="ps-solution-figure">
            <Image src={c.media.detail} alt={c.media.detailAlt[locale]} fill sizes="(min-width: 64em) 45vw, 100vw" />
          </figure>
        </div>
      </section>

      <section id="agents" data-surface="dark" className="ps-section" aria-labelledby="agents-title">
        <div className="ps-container">
          <SectionHead locale={locale} index={3} total={total} name={s.agents} title={c.agents.heading[locale]} lead={c.agents.lead[locale]} id="agents-title" className="ps-shead--split" />
          <ul className="ps-agents">
            {c.agents.items.map((agent) => (
              <li key={agent.name.en}>
                <h3 className="ps-agents-name">{agent.name[locale]}</h3>
                <p className="ps-agents-role">{agent.role[locale]}</p>
                <p className="ps-agents-gives">
                  <Triangle />
                  {agent.gives[locale]}
                </p>
              </li>
            ))}
          </ul>
          <figure className="ps-case-exploded">
            <Image src={c.media.exploded} alt={c.media.explodedAlt[locale]} fill sizes="(min-width: 80em) 80rem, 100vw" />
          </figure>
        </div>
      </section>

      <section id="mission" data-surface="light" className="ps-section ps-light" aria-labelledby="mission-title">
        <div className="ps-container">
          <SectionHead locale={locale} index={4} total={total} name={s.mission} title={c.mission.heading[locale]} lead={c.mission.lead[locale]} id="mission-title" className="ps-shead--split" />
          <ol className="ps-steps ps-steps--six">
            {c.mission.steps.map((step, i) => (
              <li key={step.title.en}>
                <span className="ps-steps-num ps-mono" dir={indexDir(locale)}>
                  {formatNumber(i + 1, locale)}
                </span>
                <h3 className="ps-h3">{step.title[locale]}</h3>
                <p>{step.line[locale]}</p>
              </li>
            ))}
          </ol>
          <p className="ps-note">{c.mission.note[locale]}</p>
        </div>
      </section>

      <section id="trust" data-surface="dark" className="ps-section" aria-labelledby="trust-title">
        <div className="ps-container">
          <SectionHead locale={locale} index={5} total={total} name={s.trust} title={c.zeroExploit.heading[locale]} lead={c.zeroExploit.lead[locale]} id="trust-title" className="ps-shead--split" />
          <div className="ps-scope">
            <div>
              <h3 className="ps-scope-title">{t.caseStudy.does}</h3>
              <ul>
                {c.zeroExploit.does[locale].map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <div className="ps-scope-never">
              <h3 className="ps-scope-title">{t.caseStudy.never}</h3>
              <ul>
                {c.zeroExploit.never[locale].map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section id="status" data-surface="dark" className="ps-section ps-section--tight-top" aria-labelledby="status-title">
        <div className="ps-container ps-split">
          <SectionHead locale={locale} index={6} total={total} name={s.status} title={c.status.heading[locale]} lead={c.status.lead[locale]} id="status-title" />
          <div className="ps-split-body">
            <p className="ps-status-count">
              <span className="ps-mono" dir={indexDir(locale)}>
                {done} / {c.status.components.length}
              </span>{" "}
              {t.caseStudy.achieved}
            </p>
            <ul className="ps-status">
              {c.status.components.map((x) => (
                <li key={x.label.en} className={x.done ? "is-done" : undefined}>
                  <span className="ps-status-dot" aria-hidden="true" />
                  <span>{x.label[locale]}</span>
                  <span className="ps-status-state">{x.done ? t.caseStudy.achieved : t.caseStudy.inDev}</span>
                </li>
              ))}
            </ul>
            <p className="ps-muted ps-status-asof">{fmt(t.caseStudy.asOf, { date: c.status.asOf[locale] })}</p>
          </div>
        </div>
      </section>

      <section id="team" data-surface="dark" className="ps-section" aria-labelledby="case-team-title">
        <div className="ps-container">
          <SectionHead locale={locale} index={7} total={total} name={s.team} title={t.caseStudy.teamLead} id="case-team-title" />
          <TeamGrid locale={locale} />
        </div>
      </section>

      <section data-surface="dark" className="ps-section ps-cta-band">
        <div className="ps-container ps-cta-inner">
          <h2 className="ps-h2">{t.caseStudy.closing}</h2>
          <div className="ps-actions">
            <Link className="ps-btn ps-btn--signal" href={href("/contact")}>
              {t.cta.start}
            </Link>
            <Link className="ps-link" href={href("/projects")}>
              {t.caseStudy.back}
              <ArrowForward />
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

function ApiCase({ locale, c }: { locale: Locale; c: ApiCaseStudy }) {
  const t = getDictionary(locale);
  const href = (path: string) => localeHref(locale, path);
  const paragraphs = c.body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <PublicShell locale={locale}>
      <section data-surface="dark" className="ps-intro">
        <div className="ps-container ps-intro-inner">
          <Link className="ps-back" href={href("/projects")}>
            <ArrowBack />
            {t.caseStudy.back}
          </Link>
          <h1 className="ps-h1">{c.title}</h1>
          <p className="ps-lead">{c.summary}</p>
        </div>
      </section>
      <section data-surface="dark" className="ps-section ps-section--tight-top">
        <div className="ps-container ps-prose">
          {paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </section>
      <section data-surface="dark" className="ps-section ps-cta-band">
        <div className="ps-container ps-cta-inner">
          <h2 className="ps-h2">{t.caseStudy.closing}</h2>
          <Link className="ps-btn ps-btn--signal" href={href("/contact")}>
            {t.cta.start}
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
