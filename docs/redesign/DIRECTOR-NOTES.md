# DIRECTOR-NOTES — instructions from the director during the run

Claude Code: read this file before every step. Apply every `OPEN` note before continuing, then change its status to `DONE — <commit hash>` (or `BLOCKED — <reason>`). Newest notes are at the bottom. Never delete notes.

Format:
```
## N-<n> · OPEN · <short title>
<instruction>
```

---

## N-1 · DONE — 7e1e585 (hero) + 4b6eb72 (divisions) · New art-directed imagery (Gemini) — use it
New high-resolution images generated for this redesign (one consistent series: black & white concrete architecture, the ONLY colour is a single thin #39FF14 light; the green triangle in the hero is the SCAR logo mark built into the building). Files in `apps/web/public/images/scar/gen/`:
- `hero-desktop.jpg` (2752×1536) — **the Home hero**. Building on the right, dark negative space on the left for the headline. For RTL (`/ar`) mirror it horizontally (`transform: scaleX(-1)` on the image layer only) so the text side stays empty. The image is already graded: no extra colour overlays; only a subtle dark gradient where text sits for contrast, and optional fine grain.
- `hero-mobile.jpg` (1536×2752) — hero on portrait/mobile (`<picture>`/art-direction or `next/image` per breakpoint). Building upper half, dark water lower 40% for text.
- `div-digital.jpg` (2624×1632) — SCAR Digital.
- `div-ai.jpg` (2624×1632) — SCAR AI.
- `div-creative.jpg` (2624×1632) — SCAR Creative.
- For **SCAR Cyber** use the existing `server-room.png`, for **SCAR Cloud** the existing `concrete-atrium.png` (same mood). **Marketing, Media, Labs** images will arrive later in the same folder as `div-marketing.jpg`, `div-media.jpg`, `div-labs.jpg` — build the division imagery so a missing file falls back gracefully (typographic panel with the triangle marker), and pick them up automatically when present (keep the names).
- Hero headline sits over the dark area; verify contrast AA. The glowing triangle is the focal point — never cover it with text or UI.
- Use `concrete-building.png` no longer as hero.

## N-2 · DONE — 4b6eb72 · Remaining division images arrived (supersedes the "arrive later" part of N-1)
Now also in `apps/web/public/images/scar/gen/` (1312×816 WebP — fine for division cards/panels, do not use them full-bleed above ~1400 px wide):
- `div-marketing.webp` — SCAR Marketing (aerial city grid, green lines).
- `div-media.webp` — SCAR Media (light through slats, one green beam).
- `div-labs.webp` — SCAR Labs (circuit macro, green LED).
- `div-cloud.webp` — SCAR Cloud (concrete atrium, green railing) — use this instead of `concrete-atrium.png` for Cloud.
SCAR Cyber keeps `server-room.png`. So all 8 divisions now have imagery from one consistent series; keep the typographic fallback anyway.

## N-3 · DONE — 3706b12 · Commit and log now — nothing is saved yet
36 minutes in, Phase 1 (and part of Phase 2) exist on disk but there are **no commits and no LOG.md entries**. The director can't review progress, and nothing can be rolled back. Right after the current step: run lint + build, then commit what is done (`redesign(phase 1): foundations — isolation, tokens, fonts, i18n /ar routes` and, when the shell is complete, `redesign(phase 2): …`), and append the matching entries to `LOG.md` (with screenshot folder). From now on: commit + LOG at least after every phase and after every Home section.

## N-4 · DONE — 7e1e585, 4b6eb72, 2b8d9e2, d6121c3, 682cf2b, aab71e2 · Director review of commit 3706b12 (phases 1-4) — good base, now elevate to premium
Reviewed `screenshots/04-phase4` (home EN/AR 1440, EN 390, os-login). Verdict: clean, coherent, RTL and Alexandria correct, dashboard untouched (os-login byte-identical ✓), SCAR Drone feature and contact are strong. Overall ≈ 3.5/5 — it still reads "well-made template", not "world-class". You have the whole night; spend it on this list, in order, committing + logging after each item:

1. **Hero = apply N-1 now.** Replace `concrete-building.png` with `gen/hero-desktop.jpg` (desktop) / `gen/hero-mobile.jpg` (≤ 768 px, art-directed). Full-bleed 100svh, image covers the whole section; headline bottom-start over the dark negative space; the glowing triangle stays visible and is the focal point (never under text). AR: mirror image layer. Add the intro sequence from the audit (image settles 1.06→1, headline lines unmask with 80 ms stagger, then a thin green line/triangle accent lights last), reduced-motion off. On 390 the headline currently crowds the top; with hero-mobile put text in the lower dark water area.
2. **Departments ("Who delivers it")** — rows are too plain. Use the N-2 images: desktop = hovering/focusing a row reveals that division's image in a fixed panel beside the list (crossfade), the active row gets the green triangle marker; mobile = small 16:10 thumbnail per row or a horizontal snap carousel. Same images as hero bands on `/divisions#slug`.
3. **Footer signature**: add a giant full-width "SCAR" wordmark (the logo SVG, outlined or low-contrast on ink) at the bottom of the footer, like premium brand sites. Keep all channels.
4. **Services ("What you get")**: on the light section, make it an editorial index — larger titles (28–32 px), hairline separators, number in Geist Mono, and a hover state that draws a green-deep underline. Avoid the 4×2 "card grid" feel; consider 2 columns × 4 rows with generous rhythm.
5. **Scroll reveals**: subtle fade/translate-in for section heads and rows (IntersectionObserver, once), plus the section rail. Reduced-motion off.
6. **Capture script**: before each full-page screenshot, scroll through the page (or set `loading="eager"` via route interception) so lazy images load — team portraits currently appear as empty boxes in the captures although they load fine live.
7. **LOG.md** is still empty: write the entries for phases 1-4 now (one entry is fine), then one per item above.
Then continue with Phase 5 as planned.

## N-5 · DONE — f4d9cd4 · Revert the globals.css cleanup (a3052e0) — dashboard can't be verified
Reviewed 04b-premium: big step up (hero, division index, team portraits, footer wordmark) — ≈ 4.2/5, well done.
But the `05-globals-css` "dashboard before/after" check is not real coverage: without a session `/os`, `/os/profile`, `/os/team` and `/portal` all render the **login page** (see `dash-after__os_1440.png`), so the authenticated dashboard screens were never compared. The owner's hard rule is "do not touch the dashboard"; leftover public CSS in `globals.css` is harmless because the new public site doesn't use those classes. Decision: **`git revert --no-edit a3052e0`** (a new revert commit, no history rewrite), confirm lint + build, and leave `globals.css` byte-identical to `6fe424d` for the rest of the run. Put the list of removable rules in `99-REPORT-FINAL.md` as a follow-up for the dashboard team instead.

## N-6 · DONE — 648dadc, 2d12ea0, 398fcdd, fecf23c, 8215a34, 9a9c32d · After Phase 5: second premium pass on inner pages
When Phase 5 is done, apply the same bar you applied to Home to: `/about`, `/divisions`, `/projects/scar-drone`, `/team/[slug]`, `/contact`, `/careers` (EN + AR, 1440 + 390). Look for: plain list/text blocks that could use the generated imagery or the drone/journey photos, weak vertical rhythm, sections without a clear focal point. Commit + LOG per page. Then write `99-REPORT-FINAL.md`.

## N-7 · DONE — 809b135, 68d50fa, ff9ec03 · Final QA + report (then stop)
Reviewed live /about and /projects/scar-drone: consistent with Home, strong. globals.css confirmed identical to 6fe424d ✓. Last steps:
1. **Lighthouse (mobile)** on a production build, not the dev server: `npm run build` then `next start -p 3001` (from apps/web), run `npx lighthouse` (no package.json change) for `/`, `/ar`, `/about`, `/projects/scar-drone`, `/contact`. Record the 4 scores per page in the report; fix anything under 90 that is in scope. Stop the 3001 server afterwards; leave the owner's dev server on 3000 running.
2. Full capture `node scripts/capture.mjs 99-final`.
3. Write `docs/redesign/99-REPORT-FINAL.md` for the **owner (non-technical reader first)**: a short "what changed" summary per page with before/after screenshot pairs (00-before vs 99-final), Lighthouse table, what still needs the owner (content approvals, real case studies, the inert placeholder social links, API needed for forms), the dashboard follow-ups (DASHBOARD-BUGS.md + the globals.css prune list), and **how to review**: `git log --oneline 6fe424d..HEAD`, run `npm run dev`, URLs to open. Do **not** push or open a PR — the owner will do that after review.
4. Commit, then print `Night run complete: docs/redesign/99-REPORT-FINAL.md` and stop.

## N-8 · DONE — 042fafe (1), 8e5ff4b (2), c38cf7c (3), f707160 (4) · Morning polish list (for the next session; the night run is complete)
Full-page review of `99-final` Home AR 1440 + EN 390 — the storytelling flow works and Arabic is excellent. Small items:
1. **Arabic bidi bug:** "السحابة وDevOps" renders as "DevOpsg السحابة" (the "و" joins the Latin run). Rewrite as "DevOps والسحابة" or "السحابة و DevOps" with an RLM, everywhere it appears (services + divisions, Home + /divisions).
2. **Footer wordmark glow:** the lit triangle at the very bottom is the brightest green on the page; reduce its glow/size by ~40% so the hero triangle stays the strongest green moment.
3. **`/ar` performance (TBT 79–84):** re-run Lighthouse after 809b135; if still < 90, investigate client JS on `/ar` (reveal observer, header, section rail) and defer what is not needed for first paint.
4. **Skip link** shows at the top of `home_en_390.png`: confirm it is only visible on keyboard focus (likely a capture artefact from the keyboard-focus pass).
