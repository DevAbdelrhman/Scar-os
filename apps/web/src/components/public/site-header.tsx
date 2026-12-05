"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import { basePath, counterpartHref } from "@/i18n/href";
import { Logo } from "./logo";
import { Triangle } from "./icons";

export type NavItem = { href: string; path: string; label: string };

type Props = {
  locale: Locale;
  homeHref: string;
  nav: NavItem[];
  /** The mobile sheet also lists Home and Careers. */
  menuNav: NavItem[];
  cta: { href: string; label: string };
  labels: {
    home: string;
    logo: string;
    primaryNav: string;
    openMenu: string;
    closeMenu: string;
    menu: string;
    switchLabel: string;
    switchTo: string;
    tagline: string;
  };
  /** The company number and its actions, shown at the foot of the mobile menu. */
  menuFoot: { number: string | null; actions: { label: string; href: string }[] };
};

function isActive(current: string, path: string) {
  if (path === "/") return current === "/";
  return current === path || current.startsWith(`${path}/`);
}

export function SiteHeader({ locale, homeHref, nav, menuNav, cta, labels, menuFoot }: Props) {
  const pathname = usePathname() ?? "/";
  const current = basePath(pathname);
  const otherLocale = locale === "en" ? "ar" : "en";
  const switchHref = counterpartHref(pathname);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const close = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) requestAnimationFrame(() => toggleRef.current?.focus());
  }, []);

  // Open menu: lock scroll, move focus inside, trap Tab, close on Escape.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    const dialog = dialogRef.current;
    const focusables = () =>
      Array.from(dialog?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? []).filter(
        (el) => el.offsetParent !== null,
      );
    focusables()[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      root.style.overflow = previous;
    };
  }, [open, close]);

  // A desktop-width viewport never shows the sheet.
  useEffect(() => {
    if (!open) return;
    const query = window.matchMedia("(min-width: 64em)");
    const onChange = () => query.matches && close(false);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [open, close]);

  const languageLink = (className: string) => (
    <Link
      className={className}
      href={switchHref}
      // Language switch is rarely used: no viewport prefetch of the other-language page (Lighthouse TBT, N-7).
      prefetch={false}
      hrefLang={otherLocale}
      lang={otherLocale}
      title={labels.switchTo}
      aria-label={labels.switchTo}
      onClick={() => setOpen(false)}
    >
      {labels.switchLabel}
    </Link>
  );

  return (
    <>
      <header className={`ps-header${scrolled ? " is-scrolled" : ""}`} id="top" data-surface-probe>
        <div className="ps-header-inner">
          <Link className="ps-header-brand" href={homeHref} aria-label={labels.home} prefetch={false}>
            <Logo label={labels.logo} />
          </Link>
          <nav className="ps-header-nav" aria-label={labels.primaryNav}>
            <ul>
              {nav.map((item) => {
                const active = isActive(current, item.path);
                return (
                  <li key={item.path}>
                    <Link href={item.href} aria-current={active ? "page" : undefined}>
                      {item.label}
                      {active ? <Triangle className="ps-nav-marker" /> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="ps-header-actions">
            {languageLink("ps-lang")}
            <Link className="ps-btn ps-btn--signal ps-header-cta" href={cta.href}>
              {cta.label}
            </Link>
            <button
              ref={toggleRef}
              className="ps-menu-toggle"
              type="button"
              aria-expanded={open}
              aria-controls="ps-menu"
              aria-label={labels.openMenu}
              onClick={() => setOpen(true)}
            >
              <span aria-hidden="true" />
              <span aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <div
        ref={dialogRef}
        id="ps-menu"
        className={`ps-menu${open ? " is-open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={labels.menu}
        hidden={!open}
      >
        <div className="ps-menu-bar">
          <Link className="ps-header-brand" href={homeHref} aria-label={labels.home} prefetch={false} onClick={() => close(false)}>
            <Logo label={labels.logo} />
          </Link>
          <button className="ps-menu-close" type="button" aria-label={labels.closeMenu} onClick={() => close()}>
            <span aria-hidden="true" />
            <span aria-hidden="true" />
          </button>
        </div>
        <nav className="ps-menu-nav" aria-label={labels.primaryNav}>
          <ul>
            {menuNav.map((item, index) => {
              const active = isActive(current, item.path);
              return (
                <li key={item.path} style={{ "--i": index } as React.CSSProperties}>
                  <Link href={item.href} aria-current={active ? "page" : undefined} onClick={() => close(false)}>
                    {active ? <Triangle className="ps-menu-marker" /> : null}
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="ps-menu-foot">
          <Link className="ps-btn ps-btn--signal ps-btn--block" href={cta.href} onClick={() => close(false)}>
            {cta.label}
          </Link>
          <div className="ps-menu-meta">
            {languageLink("ps-lang ps-lang--large")}
            {menuFoot.number ? (
              <div className="ps-menu-contact">
                <p dir="ltr" lang="en">
                  {menuFoot.number}
                </p>
                <ul>
                  {menuFoot.actions.map((action) => (
                    <li key={action.href}>
                      <a href={action.href} {...(action.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                        {action.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}
