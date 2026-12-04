"use client";

import { useEffect, useState } from "react";
import { Triangle } from "./icons";

/**
 * Slim vertical section rail for long pages (desktop only). The green triangle marks the section in view.
 * Purely a shortcut: every section is also reachable by normal scrolling and the skip link.
 */
export function SectionRail({ label, items }: { label: string; items: { id: string; name: string }[] }) {
  const [active, setActive] = useState<string | undefined>(undefined);

  useEffect(() => {
    const targets = items.map((item) => document.getElementById(item.id)).filter((el): el is HTMLElement => !!el);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
        else if (window.scrollY < (targets[0]?.offsetTop ?? 0) - window.innerHeight / 2) setActive(undefined);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    targets.forEach((t) => observer.observe(t));
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav className={`ps-rail${active ? " is-visible" : ""}`} aria-label={label}>
      <ol>
        {items.map((item, index) => (
          <li key={item.id}>
            <a href={`#${item.id}`} aria-current={active === item.id ? "true" : undefined}>
              <span className="ps-rail-num" dir="ltr">
                {String(index + 1).padStart(2, "0")}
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
