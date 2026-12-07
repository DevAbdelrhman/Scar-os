import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { getDictionary, localeHref } from "@/i18n";

/** Inner-page opening: the page's one h1 and its lead, set large on the dark surface. */
export function PageIntro({
  title,
  lead,
  children,
  className = "",
}: {
  title: string;
  lead?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section data-surface="dark" className={`ps-intro ${className}`}>
      <div className="ps-container ps-intro-inner">
        <h1 className="ps-h1">{title}</h1>
        {lead ? <p className="ps-lead">{lead}</p> : null}
        {children}
      </div>
    </section>
  );
}

/** A full-bleed, graded image band that breaks the grid once per page. */
export function ImageBand({ src, alt, priority = false, className = "" }: { src: string; alt: string; priority?: boolean; className?: string }) {
  return (
    <figure className={`ps-band ${className}`}>
      <Image src={src} alt={alt} fill sizes="100vw" preload={priority} />
      <div className="ps-grain" />
    </figure>
  );
}

/** Closing invitation used at the foot of inner pages. */
export function CtaBand({ locale, heading, line, light = false }: { locale: Locale; heading: string; line?: string; light?: boolean }) {
  const t = getDictionary(locale);
  return (
    <section data-surface={light ? "light" : "dark"} className={`ps-section ps-cta-band${light ? " ps-light" : ""}`}>
      <div className="ps-container ps-cta-inner">
        <div>
          <h2 className="ps-h2">{heading}</h2>
          {line ? <p className="ps-lead">{line}</p> : null}
        </div>
        <Link className="ps-btn ps-btn--signal" href={localeHref(locale, "/contact")}>
          {t.cta.start}
        </Link>
      </div>
    </section>
  );
}
