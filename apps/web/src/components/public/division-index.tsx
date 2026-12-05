"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Locale } from "@/i18n/config";
import { formatIndex, indexDir } from "@/i18n/number";
import { ArrowForward, Triangle } from "./icons";

export type DivisionIndexItem = {
  slug: string;
  name: string;
  line: string;
  href: string;
  label: string;
  image: { src: string; alt: string } | null;
};

/** Image for a division, or the typographic fallback panel when the file is not there yet. */
export function DivisionVisual({
  name,
  image,
  sizes,
  eager = false,
}: {
  name: string;
  image: DivisionIndexItem["image"];
  sizes: string;
  /** Load immediately: for an image that can be the page's largest paint. */
  eager?: boolean;
}) {
  if (image) return <Image src={image.src} alt={image.alt} fill sizes={sizes} loading={eager ? "eager" : undefined} />;
  return (
    <span className="ps-division-fallback" aria-hidden="true">
      <Triangle />
      <span lang="en">{name}</span>
    </span>
  );
}

/**
 * Home "Who delivers it". Desktop: hovering or focusing a row shows that division's image in a
 * panel beside the list (crossfade) and marks the row with the green triangle.
 * Mobile: each row carries its own 16:10 image; the panel is hidden.
 */
export function DivisionIndex({ locale, items }: { locale: Locale; items: DivisionIndexItem[] }) {
  const [active, setActive] = useState(0);

  return (
    <div className="ps-dindex">
      <ul className="ps-units">
        {items.map((item, i) => (
          <li key={item.slug}>
            <Link
              className={`ps-unit${i === active ? " is-active" : ""}`}
              href={item.href}
              aria-label={item.label}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
            >
              <span className="ps-unit-thumb">
                <DivisionVisual name={item.name} image={item.image} sizes="(min-width: 64em) 1px, 100vw" />
              </span>
              <Triangle className="ps-unit-marker" />
              <span className="ps-unit-name" lang="en">
                {item.name}
              </span>
              <span className="ps-unit-line">{item.line}</span>
              <ArrowForward className="ps-unit-arrow" />
            </Link>
          </li>
        ))}
      </ul>

      <div className="ps-dindex-panel" aria-hidden="true">
        {items.map((item, i) => (
          <figure key={item.slug} className={`ps-dindex-frame${i === active ? " is-active" : ""}`}>
            <DivisionVisual name={item.name} image={item.image} sizes="(min-width: 64em) 38vw, 1px" />
            <figcaption>
              <span className="ps-mono" dir={indexDir(locale)}>
                {formatIndex(i + 1, items.length, locale)}
              </span>
              <span lang="en">{item.name}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
