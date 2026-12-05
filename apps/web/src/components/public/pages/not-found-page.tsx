import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { getDictionary, localeHref } from "@/i18n";
import { ArrowForward, Triangle } from "../icons";
import { PublicShell } from "../public-shell";
import { indexDir } from "@/i18n/number";

export function NotFoundPage({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const href = (path: string) => localeHref(locale, path);
  return (
    <PublicShell locale={locale}>
      <section data-surface="dark" className="ps-nf" aria-labelledby="nf-title">
        <div className="ps-container ps-nf-inner">
          <p className="ps-nf-code" aria-hidden="true" dir={indexDir(locale)}>
            <span>4</span>
            <Triangle className="ps-nf-mark" />
            <span>4</span>
          </p>
          <div className="ps-nf-copy">
            <h1 id="nf-title" className="ps-h1">
              {t.notFound.title}
            </h1>
            <p className="ps-lead">{t.notFound.body}</p>
            <ul className="ps-nf-links">
              <li>
                <Link className="ps-btn ps-btn--signal" href={href("/")}>
                  {t.notFound.home}
                </Link>
              </li>
              <li>
                <Link className="ps-link" href={href("/divisions")}>
                  {t.nav.divisions}
                  <ArrowForward />
                </Link>
              </li>
              <li>
                <Link className="ps-link" href={href("/contact")}>
                  {t.nav.contact}
                  <ArrowForward />
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
