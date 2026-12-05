import { formatPhone, resolvedCompanyChannels } from "@/content/company";
import { dirOf, type Locale } from "@/i18n/config";
import { getDictionary, localeHref } from "@/i18n";
import { HtmlLang } from "./html-lang";
import { Reveal } from "./reveal";
import { SurfaceWatch } from "./surface-watch";
import { SiteFooter } from "./site-footer";
import { SiteHeader, type NavItem } from "./site-header";
import "@/styles/public/tokens.css";
import "@/styles/public/base.css";
import "@/styles/public/shell.css";
import "@/styles/public/sections.css";
import "@/styles/public/forms.css";
import "@/styles/public/pages.css";

/**
 * Root of every public page (and the 404). Every public style is scoped under `.public-site`
 * (src/styles/public/*.css), so nothing reaches the dashboard even though Next keeps global CSS
 * loaded across navigations. `lang`/`dir` come from the route: /ar/... is Arabic.
 */
export function PublicShell({
  locale,
  children,
  closing = false,
}: {
  locale: Locale;
  children: React.ReactNode;
  /** Show the footer's closing invitation (for pages that do not end with their own call to action). */
  closing?: boolean;
}) {
  const t = getDictionary(locale);
  const item = (path: string, label: string): NavItem => ({ path, label, href: localeHref(locale, path) });
  const nav = [
    item("/about", t.nav.about),
    item("/divisions", t.nav.divisions),
    item("/projects", t.nav.projects),
    item("/insights", t.nav.insights),
    item("/contact", t.nav.contact),
  ];
  const menuNav = [item("/", t.nav.home), ...nav.slice(0, 4), item("/careers", t.nav.careers), nav[4]];
  const channels = resolvedCompanyChannels(locale);
  const phone = channels.find((c) => c.id === "phone");
  const whatsapp = channels.find((c) => c.id === "whatsapp");
  const menuFoot = {
    number: phone ? formatPhone(phone.value) : null,
    actions: [
      ...(phone && !phone.pending ? [{ label: t.channels.call, href: phone.href }] : []),
      ...(whatsapp && !whatsapp.pending ? [{ label: t.channels.whatsapp, href: whatsapp.href }] : []),
    ],
  };

  return (
    <div className="public-site" lang={locale} dir={dirOf(locale)} data-locale={locale}>
      <HtmlLang locale={locale} />
      <Reveal />
      <SurfaceWatch />
      <a className="ps-skip" href="#main">
        {t.a11y.skip}
      </a>
      <SiteHeader
        locale={locale}
        homeHref={localeHref(locale, "/")}
        nav={nav}
        menuNav={menuNav}
        cta={{ href: localeHref(locale, "/contact"), label: t.cta.start }}
        labels={{
          home: t.a11y.home,
          logo: t.a11y.logo,
          primaryNav: t.a11y.primaryNav,
          openMenu: t.a11y.openMenu,
          closeMenu: t.a11y.closeMenu,
          menu: t.a11y.menu,
          switchLabel: t.language.switchLabel,
          switchTo: t.language.switchTo,
          tagline: t.tagline,
        }}
        menuFoot={menuFoot}
      />
      <main id="main" tabIndex={-1} className="ps-main">
        {children}
      </main>
      <SiteFooter locale={locale} closing={closing} />
    </div>
  );
}
