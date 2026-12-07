import Image from "next/image";
import Link from "next/link";
import { divisions } from "@/content/divisions";
import { team } from "@/content/team";
import type { Locale } from "@/i18n/config";
import { getDictionary, localeHref } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { CareerForm } from "../career-form";
import { Channels } from "../channels";
import { ArrowDown, ArrowForward } from "../icons";
import { LeadForm } from "../lead-form";
import { ImageBand, PageIntro } from "../page-parts";
import { PublicShell } from "../public-shell";

/* ---------------- Insights ---------------- */

export function insightsMetadata(locale: Locale) {
  const t = getDictionary(locale);
  return pageMetadata({ locale, path: "/insights", title: t.meta.insights.title, description: t.meta.insights.description });
}

export function InsightsPage({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const p = t.insightsPage;
  return (
    <PublicShell locale={locale}>
      <PageIntro title={p.title} lead={p.lead} />
      <ImageBand src="/images/scar/coast-texture.png" alt={p.imageAlt} priority className="ps-band--short" />
      <section data-surface="light" className="ps-section ps-light" aria-labelledby="topics-title">
        <div className="ps-container ps-split">
          <h2 id="topics-title" className="ps-h2">
            {p.topicsHeading}
          </h2>
          <ul className="ps-split-body ps-topics">
            {p.topics.map((topic) => (
              <li key={topic.title}>
                <h3 className="ps-h3">{topic.title}</h3>
                <p>{topic.line}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section data-surface="dark" className="ps-section ps-cta-band">
        <div className="ps-container ps-cta-inner">
          <h2 className="ps-h2">{p.ctaHeading}</h2>
          <Link className="ps-btn ps-btn--signal" href={localeHref(locale, "/contact")}>
            {p.ctaLink}
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}

/* ---------------- Contact ---------------- */

export function contactMetadata(locale: Locale) {
  const t = getDictionary(locale);
  return pageMetadata({ locale, path: "/contact", title: t.meta.contact.title, description: t.meta.contact.description });
}

export function ContactPage({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const c = t.contactPage;
  const href = (path: string) => localeHref(locale, path);
  const directory = team.filter((m) => m.contactFor);

  return (
    <PublicShell locale={locale}>
      <section data-surface="dark" className="ps-intro ps-intro--form">
        <div className="ps-container ps-contact-grid">
          <div className="ps-contact-intro">
            <div className="ps-intro-inner">
              <h1 className="ps-h1">{c.title}</h1>
              <p className="ps-lead">{c.lead}</p>
            </div>
            <div>
              <h2 className="ps-channels-heading">{t.channels.heading}</h2>
              <Channels locale={locale} variant="panel" />
            </div>
            <p className="ps-contact-careers">
              {c.careers}{" "}
              <Link className="ps-inline-link" href={href("/careers")}>
                {c.careersLink}
              </Link>
            </p>
          </div>
          <div id="form" className="ps-form-panel ps-light">
            <LeadForm
              locale={locale}
              t={t.forms}
              divisions={divisions.map((d) => ({ slug: d.slug, name: d.name }))}
              idPrefix="lead"
              privacyHref={href("/privacy")}
            />
          </div>
        </div>
      </section>

      <section data-surface="light" className="ps-section ps-light" aria-labelledby="directory-title">
        <div className="ps-container ps-directory-wrap">
          <h2 id="directory-title" className="ps-h2 ps-directory-title">
            {c.directoryHeading}
          </h2>
          <ul className="ps-directory">
            {directory.map((m) => (
              <li key={m.slug}>
                <Link className="ps-directory-item" href={href(`/team/${m.slug}`)}>
                  <span className="ps-directory-photo">
                    <Image src={m.photo} alt="" fill sizes="5.5rem" />
                  </span>
                  <span className="ps-directory-text">
                    <span className="ps-directory-topic">{m.contactFor?.[locale]}</span>
                    <span className="ps-directory-name">{m.name[locale]}</span>
                    <span className="ps-directory-role">{m.role[locale]}</span>
                  </span>
                  <ArrowForward className="ps-directory-arrow" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </PublicShell>
  );
}

/* ---------------- Careers ---------------- */

export function careersMetadata(locale: Locale) {
  const t = getDictionary(locale);
  return pageMetadata({ locale, path: "/careers", title: t.meta.careers.title, description: t.meta.careers.description });
}

export function CareersPage({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const c = t.careersPage;
  return (
    <PublicShell locale={locale}>
      <PageIntro title={c.title} lead={c.lead}>
        {/* Straight to the form: on mobile it sits below the "Why SCAR" block (N-6). */}
        <a className="ps-btn ps-btn--signal ps-intro-jump" href="#apply">
          {c.formHeading}
          <ArrowDown />
        </a>
      </PageIntro>
      <section data-surface="dark" className="ps-section ps-section--tight-top" aria-label={c.formHeading}>
        <div className="ps-container ps-contact-grid">
          <div className="ps-why">
            <h2 className="ps-h3 ps-why-title">{c.whyHeading}</h2>
            <ul>
              {c.why.map((item) => (
                <li key={item.title}>
                  <h3 className="ps-why-item">{item.title}</h3>
                  <p>{item.line}</p>
                </li>
              ))}
            </ul>
            <figure className="ps-why-photo">
              <Image src="/images/journey/faculty-01.webp" alt="" fill sizes="(min-width: 64em) 35vw, 100vw" />
            </figure>
          </div>
          <div id="apply" className="ps-form-panel ps-light">
            <h2 className="ps-h3 ps-form-heading">{c.formHeading}</h2>
            <CareerForm locale={locale} t={t.forms} privacyHref={localeHref(locale, "/privacy")} />
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

/* ---------------- Privacy ---------------- */

export function privacyMetadata(locale: Locale) {
  const t = getDictionary(locale);
  return pageMetadata({ locale, path: "/privacy", title: t.meta.privacy.title, description: t.meta.privacy.description });
}

export function PrivacyPage({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const p = t.privacyPage;
  return (
    <PublicShell locale={locale} closing>
      <PageIntro title={p.title}>
        <p className="ps-muted">{p.updated}</p>
      </PageIntro>
      <section data-surface="light" className="ps-section ps-light">
        <div className="ps-container">
          <dl className="ps-policy">
            {p.items.map((item) => (
              <div key={item.title}>
                <dt className="ps-h3">{item.title}</dt>
                <dd>{item.body}</dd>
              </div>
            ))}
          </dl>
          <p className="ps-note">{p.law}</p>
        </div>
      </section>
    </PublicShell>
  );
}
