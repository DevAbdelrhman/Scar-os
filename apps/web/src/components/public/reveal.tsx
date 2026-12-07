"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { whenIdle } from "./when-idle";

// Section heads and list rows that fade/translate in once as they enter the viewport (N-4.5).
const TARGETS = [
  ".ps-shead",
  ".ps-units > li",
  ".ps-services > li",
  ".ps-rows > li",
  ".ps-team > li",
  ".ps-facts-list > li",
  ".ps-timeline > li",
  ".ps-journey > li",
  ".ps-jump li",
  ".ps-steps > li",
  ".ps-triad > li",
  ".ps-stack > li",
  ".ps-agents > li",
  ".ps-scope > div",
  ".ps-cases > li",
  ".ps-topics > li",
  ".ps-policy > div",
  ".ps-directory > li",
  ".ps-division > *",
  ".ps-about-figure",
  ".ps-recognition",
  ".ps-feature-body",
  ".ps-cta-inner",
  ".ps-case-exploded",
].join(",");

/**
 * Progressive enhancement: content is only hidden once this has run (the root gets
 * data-reveal="on"), so it stays visible without JavaScript. Reduced motion: never enabled.
 */
export function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".public-site");
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    let observer: IntersectionObserver | undefined;
    // Deferred to idle (B3), and no forced layout: the observer's first report says where each item
    // is. Items on screen (or already scrolled past) are left alone; items below the fold are hidden
    // while off screen and fade in when they arrive. Content stays visible until then.
    const cancel = whenIdle(() => {
      const items = [...root.querySelectorAll<HTMLElement>(TARGETS)].filter((el) => !el.closest(".ps-hero, .ps-menu"));
      const armed = new WeakSet<Element>();
      root.dataset.reveal = "on";
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const el = entry.target as HTMLElement;
            if (!armed.has(el)) {
              armed.add(el);
              // An empty box means the item sits in a section that is not rendered yet
              // (content-visibility, B3), so it is off screen: arm it like any other below the fold.
              const box = entry.boundingClientRect;
              const laidOut = box.width > 0 || box.height > 0;
              if (entry.isIntersecting || (laidOut && box.top < window.innerHeight)) {
                observer?.unobserve(el);
                continue;
              }
              // Small stagger among siblings in the same list.
              const index = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
              el.style.setProperty("--ps-reveal-delay", `${Math.min(index % 6, 5) * 60}ms`);
              el.classList.add("ps-reveal");
              continue;
            }
            if (!entry.isIntersecting) continue;
            el.classList.add("is-in");
            observer?.unobserve(el);
          }
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
      );
      items.forEach((el) => observer?.observe(el));
    });

    return () => {
      cancel();
      observer?.disconnect();
    };
  }, [pathname]);

  return null;
}
