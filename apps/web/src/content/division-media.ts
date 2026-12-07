import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { Division } from "./divisions";

const PUBLIC_DIR = path.join(process.cwd(), "public");
const EXTENSIONS = ["jpg", "webp", "png"];

/**
 * Resolves a division's image at build/render time. New files dropped into
 * public/images/scar/gen/ as div-<slug>.{jpg,webp,png} are picked up automatically;
 * `null` means "no file yet": callers render the typographic fallback panel.
 */
export function divisionImageSrc(division: Division): string | null {
  const candidates = division.image.file
    ? [division.image.file]
    : EXTENSIONS.map((ext) => `/images/scar/gen/div-${division.slug}.${ext}`);
  return candidates.find((src) => fs.existsSync(path.join(PUBLIC_DIR, src))) ?? null;
}
