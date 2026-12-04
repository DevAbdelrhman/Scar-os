# DIRECTOR-NOTES — instructions from the director during the run

Claude Code: read this file before every step. Apply every `OPEN` note before continuing, then change its status to `DONE — <commit hash>` (or `BLOCKED — <reason>`). Newest notes are at the bottom. Never delete notes.

Format:
```
## N-<n> · OPEN · <short title>
<instruction>
```

---

## N-1 · OPEN · New art-directed imagery (Gemini) — use it
New high-resolution images generated for this redesign (one consistent series: black & white concrete architecture, the ONLY colour is a single thin #39FF14 light; the green triangle in the hero is the SCAR logo mark built into the building). Files in `apps/web/public/images/scar/gen/`:
- `hero-desktop.jpg` (2752×1536) — **the Home hero**. Building on the right, dark negative space on the left for the headline. For RTL (`/ar`) mirror it horizontally (`transform: scaleX(-1)` on the image layer only) so the text side stays empty. The image is already graded: no extra colour overlays; only a subtle dark gradient where text sits for contrast, and optional fine grain.
- `hero-mobile.jpg` (1536×2752) — hero on portrait/mobile (`<picture>`/art-direction or `next/image` per breakpoint). Building upper half, dark water lower 40% for text.
- `div-digital.jpg` (2624×1632) — SCAR Digital.
- `div-ai.jpg` (2624×1632) — SCAR AI.
- `div-creative.jpg` (2624×1632) — SCAR Creative.
- For **SCAR Cyber** use the existing `server-room.png`, for **SCAR Cloud** the existing `concrete-atrium.png` (same mood). **Marketing, Media, Labs** images will arrive later in the same folder as `div-marketing.jpg`, `div-media.jpg`, `div-labs.jpg` — build the division imagery so a missing file falls back gracefully (typographic panel with the triangle marker), and pick them up automatically when present (keep the names).
- Hero headline sits over the dark area; verify contrast AA. The glowing triangle is the focal point — never cover it with text or UI.
- Use `concrete-building.png` no longer as hero.

## N-2 · OPEN · Remaining division images arrived (supersedes the "arrive later" part of N-1)
Now also in `apps/web/public/images/scar/gen/` (1312×816 WebP — fine for division cards/panels, do not use them full-bleed above ~1400 px wide):
- `div-marketing.webp` — SCAR Marketing (aerial city grid, green lines).
- `div-media.webp` — SCAR Media (light through slats, one green beam).
- `div-labs.webp` — SCAR Labs (circuit macro, green LED).
- `div-cloud.webp` — SCAR Cloud (concrete atrium, green railing) — use this instead of `concrete-atrium.png` for Cloud.
SCAR Cyber keeps `server-room.png`. So all 8 divisions now have imagery from one consistent series; keep the typographic fallback anyway.

## N-3 · OPEN · Commit and log now — nothing is saved yet
36 minutes in, Phase 1 (and part of Phase 2) exist on disk but there are **no commits and no LOG.md entries**. The director can't review progress, and nothing can be rolled back. Right after the current step: run lint + build, then commit what is done (`redesign(phase 1): foundations — isolation, tokens, fonts, i18n /ar routes` and, when the shell is complete, `redesign(phase 2): …`), and append the matching entries to `LOG.md` (with screenshot folder). From now on: commit + LOG at least after every phase and after every Home section.
