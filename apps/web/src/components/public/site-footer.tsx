import Link from "next/link";
import { company } from "@/content/company";
import type { Locale } from "@/i18n/config";
import { fmt, getDictionary, localeHref } from "@/i18n";
import { Channels } from "./channels";
import { ArrowExternal } from "./icons";
import { LanguageLink } from "./language-link";
import { Logo } from "./logo";

/** `closing`: show the large "Have something to build?" invitation. Off on pages that already end with their own. */
export function SiteFooter({ locale, closing = false }: { locale: Locale; closing?: boolean }) {
  const t = getDictionary(locale);
  const href = (path: string) => localeHref(locale, path);
  const year = new Date().getFullYear();

  return (
    <footer data-surface="dark" className="ps-footer">
      <div className="ps-container">
        {closing ? (
          <div className="ps-footer-cta">
            <p className="ps-footer-statement">{t.footer.statement}</p>
            <Link className="ps-btn ps-btn--signal" href={href("/contact")}>
              {t.cta.start}
            </Link>
          </div>
        ) : null}

        <div className="ps-footer-grid">
          <div className="ps-footer-brand">
            <Link href={href("/")} aria-label={t.a11y.home}>
              <Logo label={t.a11y.logo} />
            </Link>
            <p>{t.tagline}</p>
          </div>

          <nav className="ps-footer-nav" aria-label={t.a11y.footerNav}>
            <div>
              <h2 className="ps-footer-heading">{t.footer.company}</h2>
              <ul>
                <li><Link href={href("/about")}>{t.nav.about}</Link></li>
                <li><Link href={href("/divisions")}>{t.nav.divisions}</Link></li>
                <li><Link href={href("/careers")}>{t.nav.careers}</Link></li>
                <li><Link href={href("/contact")}>{t.nav.contact}</Link></li>
              </ul>
            </div>
            <div>
              <h2 className="ps-footer-heading">{t.footer.work}</h2>
              <ul>
                <li><Link href={href("/projects")}>{t.nav.projects}</Link></li>
                <li><Link href={href("/projects/scar-drone")}>SCAR Drone</Link></li>
                <li><Link href={href("/insights")}>{t.nav.insights}</Link></li>
                <li>
                  <a href={company.droneSite[locale]} target="_blank" rel="noopener noreferrer">
                    {t.cta.visitDrone} <ArrowExternal />
                    <span className="ps-sr-only"> ({t.a11y.newTab})</span>
                  </a>
                </li>
              </ul>
            </div>
          </nav>

          <div className="ps-footer-contact">
            <h2 className="ps-footer-heading">{t.footer.contact}</h2>
            <Channels locale={locale} variant="footer" />
          </div>
        </div>

        <div className="ps-footer-bottom">
          <p>{fmt(t.footer.rights, { year })}</p>
          <ul>
            <li><Link href={href("/privacy")}>{t.nav.privacy}</Link></li>
            <li>
              <LanguageLink locale={locale} label={t.language.switchLabel} title={t.language.switchTo} className="ps-lang ps-lang--quiet" />
            </li>
            <li>
              {/* Full page load on purpose: the dashboard's head script applies the saved OS preferences on load. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a className="ps-footer-quiet" href="/os/login">{t.footer.teamLogin}</a>
            </li>
            <li><a href="#top">{t.footer.backToTop}</a></li>
          </ul>
        </div>
      </div>

      {/* Signature: the wordmark at full width, outlined, set into the bottom edge. */}
      <div className="ps-footer-mark" aria-hidden="true">
        <Logo decorative className="ps-footer-logo" />
      </div>
    </footer>
  );
}
