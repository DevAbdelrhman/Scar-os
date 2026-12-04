# 01 — TASK: Full audit of the public site (no redesign yet)

Read `00-BRIEF.md` first. In this task you change NO product code. The only files you may create/edit:
- a screenshot script (e.g. `apps/web/scripts/capture.mjs`),
- `docs/redesign/02-REPORT-AUDIT.md`,
- `docs/redesign/screenshots/**`,
- one line in the root `.gitignore`: `docs/redesign/screenshots/`.

## Steps
1. **Map the site.** For every public route: page file → components → sections (in order) → data source (hardcoded / API) → API calls → interactive elements. Include header, mobile menu, footer, 404.
2. **Health checks.** Run `npm run lint` and `npm run build` from the repo root. Record every error/warning with file:line. Do not fix them.
3. **Screenshots (baseline "before").** The user has `npm run dev` running at http://localhost:3000. If Playwright browsers are missing run `npx playwright install chromium`. Capture full-page at 1440×900 and 390×844 for every public route, in EN and — where a language toggle exists — in AR (click the toggle). Also capture `/os/login` once (regression baseline for the dashboard only). Save to `docs/redesign/screenshots/00-before/` with names like `home_en_1440.png`. Also capture the mobile menu open. Record browser console errors per page.
4. **Look at every screenshot yourself** and audit each page and each section:
   - what it contains, what works, what is broken (visual, functional, responsive, RTL),
   - visual quality score 1–5 against the brief's quality bar,
   - a specific premium redesign proposal (layout, imagery, typography, motion, copy improvements).
5. **Language audit.** List every user-visible string that is English-only (file:line), every place the language resets or is hardcoded (e.g. `language=en` fetches), and how `<html lang/dir>` behaves. Check how Arabic text renders (font fallback).
6. **CSS audit.** Which parts of `globals.css` are public-site vs dashboard vs shared tokens; dead/duplicated rules; what it takes to isolate public styles safely.
7. **Content & data audit.** Duplicated data (divisions/departments lists, two different contact forms), broken or misleading links/CTAs, placeholder content (e.g. team cards without photos), empty states (projects, insights) and form loading/error/success states when the API is not running.
8. **Images.** Evaluate the 4 images in `public/images/scar/`. Recommend art direction for the new hero and section imagery (what to show, mood, treatment), and say where existing images can stay.
9. **Proposals.**
   - i18n architecture: compare (a) context + persisted cookie/localStorage vs (b) locale routes (`/ar/...`) — trade-offs for SEO, effort, risk to dashboard. Recommend one.
   - Design direction: two distinct directions, each with typography (EN + AR font pairing), grid, color usage of the green, motion language, hero concept. Recommend one.
   - Dependencies you would want (fonts, etc.) with justification — proposals only.
   - Phase plan (phases 1–5 from the brief) broken into concrete tasks with the files each touches.

## Report format — `docs/redesign/02-REPORT-AUDIT.md`
1. Summary (10 lines max): overall state + top 10 problems ranked.
2. Site map table.
3. Health checks (lint/build/console).
4. Page-by-page, section-by-section audit (with screenshot filenames).
5. Language audit.
6. CSS audit.
7. Content, links, forms, empty states.
8. Images & art direction.
9. Proposals (i18n, two design directions + recommendation, dependencies, phase plan).
10. Open questions for the director.

When the report is written: **STOP** and tell the user "Audit report ready: docs/redesign/02-REPORT-AUDIT.md".
