"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/i18n/config";
import { formatNumber, indexDir } from "@/i18n/number";
import { Triangle } from "./icons";
import { whenIdle } from "./when-idle";

/**
 * Slim vertical section rail for long pages (desktop only). The green triangle marks the section in view.
 * Purely a shortcut: every section is also reachable by normal scrolling and the skip link.
 */
export function SectionRail({ locale, label, items }: { locale: Locale; label: string; items: { id: string; name: string }[] }) {
  const [active, setActive] = useState<string | undefined>(undefined);

  useEffect(() => {
    let observer: IntersectionObserver | undefined;
    // Not needed for the first paint (the rail stays hidden until a section is in view): idle (B3).
    const cancel = whenIdle(() => {
      const targets = items.map((item) => document.getElementById(item.id)).filter((el): el is HTMLElement => !!el);
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          if (visible[0]) setActive(visible[0].target.id);
          else if (window.scrollY < (targets[0]?.offsetTop ?? 0) - window.innerHeight / 2) setActive(undefined);
        },
        { rootMargin: "-45% 0px -50% 0px" },
      );
      targets.forEach((t) => observer?.observe(t));
    });
    return () => {
      cancel();
      observer?.disconnect();
    };
  }, [items]);

  return (
    <nav className={`ps-rail${active ? " is-visible" : ""}`} aria-label={label} data-surface-probe>
      <ol>
        {items.map((item, index) => (
          <li key={item.id} data-surface-probe>
            <a href={`#${item.id}`} aria-current={active === item.id ? "true" : undefined}>
              <span className="ps-rail-num" dir={indexDir(locale)}>
                {formatNumber(index + 1, locale)}
              </span>
              <span className="ps-rail-name">{item.name}</span>
              <Triangle className="ps-rail-marker" />
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
