"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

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

    const items = [...root.querySelectorAll<HTMLElement>(TARGETS)].filter((el) => !el.closest(".ps-hero, .ps-menu"));
    items.forEach((el) => {
      // Small stagger among siblings in the same list.
      const index = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
      el.style.setProperty("--ps-reveal-delay", `${Math.min(index % 6, 5) * 60}ms`);
      el.classList.add("ps-reveal");
    });
    root.dataset.reveal = "on";

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    items.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
