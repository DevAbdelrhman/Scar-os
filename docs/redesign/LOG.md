# LOG — implementer progress (append only)

Claude Code appends one entry per completed step/phase, newest at the bottom:

```
## <phase.step> · <title> · <time> · commit <hash>
- Done: …
- Files: …
- Checks: lint ✓/✗ · build ✓/✗ · /os/login unchanged ✓/✗
- Screenshots: screenshots/<folder>/…
- Self-score vs brief (1–5): …
- Known issues / needs director: …
```

---

## 1–4 · Foundations, shell, Home, inner pages (one combined commit) · 01:49 · commit 3706b12
Phases 1–4 were built together before the first commit, so they share one commit and one capture. N-3 is about exactly this: from here on there is a commit and a LOG entry after every step.

- Done:
  - **Phase 1, foundations.** Every public rule sits under `.public-site` with `ps-` classes in `src/styles/public/*` (tokens, base, shell, sections, forms, pages). `globals.css` is untouched.
    - Fonts: Alexandria + Geist Mono via `next/font` (in `layout.tsx`, fonts/head script/metadata only). The head script applies OS preferences only on `/os` and `/portal`; public lang/dir comes from the path.
    - i18n: typed EN/AR dictionaries (a missing AR key fails the build), `localeHref`/`counterpartHref`, and `pageMetadata` with `alternates.languages`. `/ar/**` routes are thin wrappers.
    - Content modules copied from scar-drone: 10 team members, channels (placeholders render inert), recognition, the SCAR Drone case. Divisions come from one source.
  - **Phase 2, shell.** Header with an active-page triangle marker, the language link to the counterpart URL, and "Start a project". The full-screen mobile menu traps focus, closes on Esc, locks scroll, restores focus to the toggle, and auto-closes at desktop width.
    - Footer has channels, Privacy, a quiet "Team login", and Back to top. Skip link.
    - 404 in EN and AR ("Signal lost.", "4▲4" mark). Unknown `/ar/*` routes return a real 404 status via `app/ar/[...missing]`.
  - **Phase 3, Home.** The hero image swap point is the `HERO` const. The hero has a grade, grain and an animated green seam on the light slit, mirrored in RTL.
    - The real-facts strip, then sections 01–06 (About, Services, Divisions, SCAR Drone feature with ambient video, Team, Contact with the lead form).
    - A section rail appears after the hero, ≥90em only.
  - **Phase 4, inner pages.** About (story timeline, approach, recognition, team), Divisions (anchored, `/contact?service=slug` preselects), Projects (SCAR Drone first, then API cases), the static SCAR Drone case study, Insights ("coming soon"), Contact (channels and a who-to-ask directory), Careers, Privacy, and `/team/[slug]` × 10, all in EN and AR.
    - Case studies are fetched server-side through `API_UPSTREAM` with a 2.5 s timeout and a `[]` fallback. A static slug wins. `notFound()` and `generateMetadata` are in place.
  - **Forms.** Same endpoints and the same payload fields as 00-before (verified in report.json); `language` follows the page.
    - Inline validation is in the page language: `aria-invalid`, focus on the first error, an error summary, `aria-live`, and a focused success panel.
- Files: `apps/web/src/{app/**/page.tsx, app/ar/**, app/not-found.tsx, app/layout.tsx, components/public/**, content/**, i18n/**, styles/public/**}`, `public/images/{team,drone,journey}/`, `public/video/`, `scripts/capture.mjs` (AR by URL, new selectors and routes, validation check).
- Checks: lint ✓ · build ✓ (48 static pages) · /os/login unchanged ✓ (pixel-identical to 00-before at 1440 and 390) · no horizontal overflow at 375/390/1440 on any of the 24 routes ✓ · AR `html lang="ar" dir="rtl"`, Alexandria rendered on every AR page ✓ · menu Esc/focus/scroll-lock ✓ on every page · no English left in AR outside brand names (DOM scan of 12 AR routes) ✓
- Screenshots: `screenshots/04-phase4/` (`*_en_1440`, `*_ar_1440`, `*_en_390`, `*_ar_390`, `*_menu-open_*`, `*_form-{error,success,loading,invalid}_*`, `os-login_*`, `report.json`)
- Self-score vs brief (1–5): 4. The Home hero still uses `concrete-building.png`; N-1/N-2 imagery is the next step.
- Known issues / needs director:
  - `package-lock.json` was already modified before the run and is out of scope, so it is not committed. `apps/web/tsconfig.tsbuildinfo` (a build artifact) and `.playwright-mcp/` (local tool output) are not committed either.
  - The pre-existing `.gitignore` change (it ignores `docs/redesign/screenshots/` and `.claude/settings.local.json`) is committed. As a result, screenshot folders are local only.
  - Bug fixed: the careers form sent `portfolio_url: ""`, which the API (`HttpUrl | None`) rejects with 422. An empty value is now sent as `null`. No other payload change.
  - Tailwind v4 generates `ps-<number>` utilities (padding-inline-start) from scanned class names. `.ps-404` collided, so it was renamed to `.ps-nf`. Avoid numeric `ps-` class names.
  - Dev only: on `/ar/*` 404s React logs "Encountered a script tag…" because the error shell re-renders `<html>` with the layout's head script. There is no production impact.
  - View Transitions are skipped: they need a `next.config.ts` flag, and that file is off-limits.
  - Brand icon paths (WhatsApp, GitHub, etc.) were drawn from memory because simple-icons wasn't available offline. They look right in screenshots. LinkedIn uses scar-drone's exact path.
  - Pending (placeholder) channels from scar-drone render inert, as designed there: website, LinkedIn, GitHub, email, Facebook, Instagram, X, TikTok.
  - Case-study API data can't be mocked from the browser any more (server-side fetch). The populated state shows only when the API runs.

## N-4.1 · Home hero: art-directed stills and traced signal (N-1) · 01:56 · commit 7e1e585
- Done:
  - `gen/hero-desktop.jpg` is used on landscape and `gen/hero-mobile.jpg` on portrait (`(max-width: 48em), (max-aspect-ratio: 4/5)`). This is done with `<picture>` + `getImageProps`, and two media-scoped `<link rel=preload>`, so only the matching file is fetched.
  - No colour overlay on the image; only a subtle shade under the text.
  - The headline is resized (≤ 6.5rem) so it stays in the dark half and clears the triangle at every width checked (1440, 1024, 820 portrait, 390).
  - On portrait the text starts at 60svh, below the waterline.
  - Sequence: settle 1.06→1, lines unmask with an 80 ms stagger, lead and CTAs fade in. Then an SVG trace of the triangle's legs (geometry measured on each still) lights last, with its reflection drawing after.
  - AR mirrors the image layer, and the trace with it. Reduced motion disables everything.
  - `concrete-building.png` is no longer used as the hero.
- Files: `components/public/pages/home-page.tsx`, `styles/public/sections.css`, dictionaries (hero alt text describes the new image).
- Checks: lint ✓ · build ✓ · /os/login untouched (no shared files changed) · visual 1440 EN/AR, 820×1180, 390 EN/AR ✓
- Screenshots: checked live; included in the next capture.
- Self-score: 4.5. The hero now has a single focal point and it belongs to SCAR.
- Known issues: none.
