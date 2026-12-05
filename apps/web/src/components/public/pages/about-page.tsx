import Image from "next/image";
import Link from "next/link";
import { recognition } from "@/content/company";
import type { Locale } from "@/i18n/config";
import { getDictionary, localeHref } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { ArrowForward, Triangle } from "../icons";
import { CtaBand, ImageBand, PageIntro } from "../page-parts";
import { PublicShell } from "../public-shell";
import { SectionHead } from "../section-head";
import { SectionRail } from "../section-rail";
import { TeamGrid } from "../team-grid";
import { formatNumber, indexDir } from "@/i18n/number";

export function aboutMetadata(locale: Locale) {
  const t = getDictionary(locale);
  return pageMetadata({ locale, path: "/about", title: t.meta.about.title, description: t.meta.about.description });
}


export function AboutPage({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const a = t.about;
  const total = 5;
  const rail = [
    { id: "how", name: a.sections.how },
    { id: "story", name: a.sections.story },
    { id: "approach", name: a.sections.approach },
    { id: "recognition", name: a.sections.recognition },
    { id: "team", name: a.sections.team },
  ];

  return (
    <PublicShell locale={locale}>
      <PageIntro title={a.title} lead={a.lead} />
      <ImageBand src="/images/scar/concrete-atrium.png" alt={t.home.about.imageAlt} priority />
      <SectionRail locale={locale} label={t.a11y.sections} items={rail} />

      <section id="how" data-surface="light" className="ps-section ps-light" aria-labelledby="how-title">
        <div className="ps-container ps-split">
          <SectionHead locale={locale} index={1} total={total} name={a.sections.how} title={a.how.heading} id="how-title" />
          <div className="ps-split-body">
            <p className="ps-about-body">{a.how.body}</p>
            <Link className="ps-link" href={localeHref(locale, "/divisions")}>
              {a.how.link}
              <ArrowForward />
            </Link>
          </div>
        </div>
      </section>

      <section id="story" data-surface="dark" className="ps-section" aria-labelledby="story-title">
        <div className="ps-container">
          <SectionHead locale={locale} index={2} total={total} name={a.sections.story} title={a.story.heading} id="story-title" />
          <ol className="ps-timeline">
            {a.story.steps.map((step, i) => {
              const now = i === a.story.steps.length - 1;
              return (
                <li key={step.tag} className={now ? "is-now" : undefined}>
                  <span className="ps-timeline-mark" aria-hidden="true">
                    {now ? <Triangle /> : null}
                  </span>
                  <span className="ps-timeline-num ps-mono" dir={indexDir(locale)}>
                    {formatNumber(i + 1, locale)}
                  </span>
                  <h3 className="ps-timeline-tag">{step.tag}</h3>
                  <p>{step.line}</p>
                </li>
              );
            })}
          </ol>
          {/* Focusable so keyboard users can scroll it when it becomes a swipe row on mobile. */}
          <ul className="ps-journey" aria-label={a.sections.story} tabIndex={0}>
            {a.story.photos.map((photo) => (
              <li key={photo.src}>
                <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 64em) 30vw, 80vw" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="approach" data-surface="light" className="ps-section ps-light" aria-labelledby="approach-title">
        <div className="ps-container">
          <SectionHead locale={locale} index={3} total={total} name={a.sections.approach} title={a.approach.heading} id="approach-title" />
          <ol className="ps-steps">
            {a.approach.steps.map((step, i) => (
              <li key={step.title}>
                <span className="ps-steps-num ps-mono" dir={indexDir(locale)}>
                  {formatNumber(i + 1, locale)}
                </span>
                <h3 className="ps-h3">{step.title}</h3>
                <p>{step.line}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="recognition" data-surface="dark" className="ps-section" aria-labelledby="recognition-title">
        <div className="ps-container">
          <SectionHead locale={locale} index={4} total={total} name={a.sections.recognition} title={a.recognition.heading} id="recognition-title" />
          <div className="ps-recognition">
            <figure className="ps-recognition-photo">
              <Image src="/images/journey/hackathon-04.webp" alt={a.recognition.photoAlt} fill sizes="(min-width: 64em) 58vw, 100vw" />
            </figure>
            <div className="ps-recognition-body">
              <p className="ps-recognition-kicker">
                <span lang="en">{recognition.title}</span>
                <span className="ps-muted">{recognition.place[locale]}</span>
              </p>
              <h3 className="ps-h3">{recognition.result[locale]}</h3>
              <p className="ps-body">{recognition.description[locale]}</p>
              <dl className="ps-facts-dl">
                {recognition.facts.map((fact) => (
                  <div key={fact.label.en}>
                    <dt>{fact.label[locale]}</dt>
                    <dd>{fact.value[locale]}</dd>
                  </div>
                ))}
                <div>
                  <dt>{t.projectsPage.year}</dt>
                  <dd>{recognition.date[locale]}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      <section id="team" data-surface="dark" className="ps-section" aria-labelledby="team-title">
        <div className="ps-container">
          <SectionHead locale={locale} index={5} total={total} name={a.sections.team} title={a.team.heading} lead={a.team.lead} id="team-title" className="ps-shead--split" />
          <TeamGrid locale={locale} />
        </div>
      </section>

      <CtaBand locale={locale} heading={a.cta.heading} line={a.cta.line} />
    </PublicShell>
  );
}
