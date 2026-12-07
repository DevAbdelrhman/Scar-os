"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { whenIdle } from "./when-idle";

/**
 * Fixed elements that float over the page (marked `data-surface-probe`: the header, the section
 * rail and each of its items) take the surface of the section beneath them, as `data-surface="dark" | "light"` (A3).
 * Sections declare their surface where they are rendered (`data-surface` on each section, band,
 * division block and the footer); the innermost one under the element's middle wins. Vertical
 * ranges are compared rather than hit-testing, so full-bleed paper drawn with a shadow counts too.
 */
export function SurfaceWatch() {
  const pathname = usePathname();

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const surfaces = [...document.querySelectorAll<HTMLElement>(".public-site [data-surface]:not([data-surface-probe])")].map((el) => {
        const r = el.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, surface: el.dataset.surface ?? "dark" };
      });
      for (const el of document.querySelectorAll<HTMLElement>(".public-site [data-surface-probe]")) {
        const box = el.getBoundingClientRect();
        if (!box.height) continue; // not displayed at this width
        const y = box.top + box.height / 2;
        let surface = "dark";
        // Document order: the last match is the innermost surface.
        for (const s of surfaces) if (s.top <= y && s.bottom > y) surface = s.surface;
        if (el.dataset.surface !== surface) el.dataset.surface = surface;
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // The page starts on a dark hero, which is the default: the first probe can wait for idle (B3).
    const cancel = whenIdle(() => {
      update();
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", schedule);
    });
    return () => {
      cancel();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [pathname]);

  return null;
}
