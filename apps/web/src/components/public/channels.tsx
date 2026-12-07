import { company, formatPhone, resolvedCompanyChannels, type ResolvedLink } from "@/content/company";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { ArrowExternal, PlatformIcon } from "./icons";

/**
 * One channel link. A placeholder channel (pending in scar-drone's company.json) renders exactly as designed
 * but inert: no href, aria-disabled, out of the tab order — the same rule as scar-drone's ChannelAnchor.
 */
export function ChannelAnchor({
  link,
  className,
  children,
  label,
}: {
  link: ResolvedLink;
  className?: string;
  children: React.ReactNode;
  label?: string;
}) {
  if (link.pending)
    return (
      <a className={className} role="link" aria-disabled="true" data-pending="" aria-label={label} title={label}>
        {children}
      </a>
    );
  return (
    <a
      className={className}
      href={link.href}
      aria-label={label}
      title={label}
      {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
    </a>
  );
}

/** Company channels: the number with Call / WhatsApp, the email, the city, then every other platform as an icon. */
export function Channels({ locale, variant }: { locale: Locale; variant: "footer" | "panel" | "compact" }) {
  const t = getDictionary(locale);
  const all = resolvedCompanyChannels(locale);
  const phone = all.find((l) => l.id === "phone");
  const whatsapp = all.find((l) => l.id === "whatsapp");
  const email = all.find((l) => l.id === "email");
  const others = all.filter((l) => l.id !== "phone" && l.id !== "whatsapp" && l.id !== "email");
  const number = phone ? formatPhone(phone.value) : null;

  return (
    <div className={`ps-channels ps-channels--${variant}`}>
      {number ? (
        <div className="ps-channels-number">
          <p className="ps-channels-value" dir="ltr" lang="en">
            {number}
          </p>
          <ul className="ps-channels-actions">
            {phone ? (
              <li>
                <ChannelAnchor link={phone} className="ps-channel-action" label={`${t.channels.call} ${number}`}>
                  <PlatformIcon id="phone" />
                  <span>{t.channels.call}</span>
                </ChannelAnchor>
              </li>
            ) : null}
            {whatsapp ? (
              <li>
                <ChannelAnchor link={whatsapp} className="ps-channel-action" label={`${t.channels.whatsapp} ${number}`}>
                  <PlatformIcon id="whatsapp" />
                  <span>{t.channels.whatsapp}</span>
                  <ArrowExternal className="ps-channel-ext" />
                </ChannelAnchor>
              </li>
            ) : null}
          </ul>
        </div>
      ) : null}
      {email ? (
        <ChannelAnchor link={email} className="ps-channel-email" label={t.channels.email}>
          <PlatformIcon id="email" />
          <span dir="ltr" lang="en">
            {email.value}
          </span>
        </ChannelAnchor>
      ) : null}
      {variant === "compact" ? null : (
      <p className="ps-channel-city">
        <span>{company.city[locale]}</span>
        <span className={locale === "en" ? "ps-mono" : "ps-channel-coords"} dir={locale === "en" ? "ltr" : undefined}>
          {company.coordinates[locale]}
        </span>
      </p>
      )}
      {others.length && variant !== "compact" ? (
        <div className="ps-channels-elsewhere">
          <p className="ps-channels-label">{t.channels.elsewhere}</p>
          <ul>
            {others.map((link) => (
              <li key={link.id}>
                <ChannelAnchor link={link} className="ps-channel-icon" label={link.label}>
                  <PlatformIcon id={link.id} />
                </ChannelAnchor>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
