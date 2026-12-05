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

## N-4.2 · Division imagery: Home crossfade index and /divisions bands (N-1, N-2) · 02:00 · commit 4b6eb72
- Done:
  - Every division has an image from the generated series: digital/ai/creative `.jpg`; marketing/media/labs/cloud `.webp` (Cloud uses the new `div-cloud.webp` instead of `concrete-atrium.png`); Cyber uses `server-room.png`. Alt text is written from what each image shows, in EN and AR.
  - `content/division-media.ts` (server-only) resolves `gen/div-<slug>.{jpg,webp,png}` at render time, so new files are picked up automatically. A missing file renders a typographic panel with the triangle.
  - Home "Who delivers it" is now `DivisionIndex`.
    - Desktop (≥64em): a sticky 4:5 panel beside the list. Hovering or keyboard-focusing a row crossfades its image (opacity 0.6 s, a slight settle) and gives the row the green triangle, an indent and a green arrow.
    - Mobile: each row has a 16:10 thumbnail at the start (mirrored in AR).
  - `/divisions` opens each anchored division with the same image as a 21:9 band (16:10 on mobile). The `:target` division gets a green hairline.
- Files: `components/public/division-index.tsx` (new), `content/division-media.ts` (new), `content/divisions.ts`, `pages/home-page.tsx`, `pages/divisions-page.tsx`, `styles/public/sections.css`, `styles/public/pages.css`.
- Checks: lint ✓ · build ✓ · /os/login untouched · visual: Home 1440 hover state, Home AR 390, /divisions#media 1440 ✓
- Self-score: 4.5.
- Known issues: the 1312 px webp images display at most ~1265 px wide inside the container (not full-bleed), as N-2 requires.

## N-4.3 · Footer signature wordmark · 02:02 · commit 2b8d9e2
- Done: Every public page's footer ends with a full-width SCAR wordmark. The letters are outlined in a 1 px non-scaling hairline on ink with a 2.5 % fill. The triangle is the only lit element, with a soft glow. The mark's lower edge bleeds into the page bottom. It is `aria-hidden`; `Logo` gained a `decorative` mode. The footer bottom bar and all channels are unchanged.
- Files: `components/public/logo.tsx`, `components/public/site-footer.tsx`, `styles/public/shell.css`.
- Checks: lint ✓ · build ✓ · /os/login untouched (`scar-logo.tsx` is not modified) · visual 1440 EN, 390 AR ✓ · no overflow (the footer clips its own bleed).
- Self-score: 4.5.
- Known issues: none.

## N-4.4 · Services as an editorial index · 02:14 · commit d6121c3
- Done:
  - "What you get" is a 2 × 4 index on the light section: Geist Mono numbers, 24–32 px titles, hairline separators. One column on mobile.
  - Each entry is a link to `/contact?service=<slug>#form`, which preselects the service.
  - Hover/focus draws a 2 px `#167A06` underline under the title (from the inline start, so it mirrors in AR) and nudges the arrow.
- Files: `pages/home-page.tsx`, `styles/public/sections.css`.
- Checks: lint ✓ · build ✓ · visual 1440 EN (hover), 390 AR ✓
- Self-score: 4.5.
- Known issues: none.

## N-4.5 · Scroll reveals · 02:14 · commit 682cf2b
- Done:
  - `components/public/reveal.tsx`, mounted once in `PublicShell`, uses one IntersectionObserver per page. Section heads and list rows (units, services, team, timeline, steps, agents, cases, directory, policy and others) fade in and rise 1.25 rem, once, with a 60 ms sibling stagger.
  - Progressive enhancement: nothing is hidden until JS arms the root with `data-reveal="on"`.
  - Reduced motion: the script never arms, and the reduced-motion block forces `.ps-reveal` visible.
  - It re-arms on client navigation. The section rail stays (Home, About, Divisions, case study).
- Checks: lint ✓ · build ✓. After a full scroll no reveal target is left hidden on 11 routes (EN and AR Home included). Reduced motion: not armed, all heads visible, hero lines static ✓
- Self-score: 4.
- Known issues: this reverses my earlier "no scroll reveals" call, which was Direction A's single-motion-moment reading. The director's N-4.5 takes precedence.

## N-4.6 · Capture script loads lazy images · 02:14 · commit aab71e2
- Done: `settle()` waits for the reveal script, switches lazy images to eager, scrolls through, waits for every image to load, and marks reveals shown before each full-page shot.
- Checks: `screenshots/04b-premium/`: team portraits, division panel and footer wordmark all render. /os/login is still pixel-identical to 00-before (1440 and 390) ✓
- Screenshots: `screenshots/04b-premium/`

## N-4.7 · LOG written
- Done: the combined entry for phases 1–4 plus one entry per N-4 item above.

## 5.1 · Retire old public components, bilingual sitemap, smoke tests · 02:37 · commit 5922b0e (+ ef8a623)
- Done:
  - Deleted `public-home.tsx`, `public-site.tsx` and `career-application-form.tsx`. Nothing imports them anymore; grep matches only the `public-site` class name in the new shell.
  - `sitemap.xml` lists every public page in EN and AR (case study, ten team profiles and privacy included), each with `hreflang` en/ar/x-default alternates.
  - `tests/smoke.spec.ts` now covers:
    - the new 404 copy with a real 404 status, plus the AR 404;
    - every public page: status 200, one h1 and no overflow, in both languages;
    - `lang`/`dir` on /ar;
    - the mobile menu: Esc closes it, scroll is locked, focus is restored;
    - contact validation and unchanged lead payload keys (mocked);
    - sitemap alternates.
    The dashboard tests are unchanged.
  - ef8a623 untracks a Playwright `test-results` file that slipped into 5922b0e.
- Checks: lint ✓ · build ✓ · `npx playwright test` 36/36 (desktop and mobile projects) ✓
- Self-score: 4.5.
- Known issues: none.

## 5.2 · Dead public-only rules removed from globals.css · 02:37 · commit a3052e0
- Done:
  - Removed 401 selectors whose classes were used only by the retired public components: 2641 → 2170 lines.
  - Classes the dashboard still uses (`hero`, `section`, `footer`, `field`, `button-*`, `team-grid`, …) are kept. In mixed selector lists only the dead selectors were removed.
  - The full list is in `05-GLOBALS-PRUNE.md`.
- Checks:
  - Dashboard before/after screenshots are pixel-identical: /os/login, /os, /os/profile, /os/team and /portal, at 1440 and 390. Saved in `screenshots/05-globals-css/`.
  - The served CSS was confirmed to be the pruned file.
  - lint ✓ · build ✓
- Self-score: 4.5.
- Known issues: authenticated dashboard screens could not be captured without credentials. The removed classes do not occur in any dashboard component.

## 5.3 · Share cards, font-swap CLS fix, a11y audit, dashboard bug log · 02:39 · commit 770571a
- Done:
  - Branded 1200×630 OG and Twitter cards per language: `public/images/scar/og-{en,ar}.jpg`, made from the hero image, the real logo SVG, the tagline and the site fonts. The AR card is mirrored.
  - CLS fix. A cold load of Home at 1440 shifted 0.115. Cause: the hero title cap `11ch` depends on the width of the "0" glyph, which differs between Sora and its fallback. Changes:
    - The cap is now in em, at the same rendered width (EN 8.3em, AR 7.75em).
    - A metric-matched `Sora Fallback` (local Arial, `size-adjust` measured in the browser) is used in the public stack only.
  - axe-core (already in node_modules, nothing installed), WCAG 2.1 AA plus best practices: 0 violations on 11 routes × EN/AR × 1440/390. The AR 404 "region" finding happens only in dev; the production 404 is clean.
  - `DASHBOARD-BUGS.md`: the magenta login triangle (`globals.css:439`) and the RTL double-reverse (`:844–845`), logged and not fixed.
- Checks:
  - CLS worst case 0.024 over 36 cold production loads (3 widths × 6 routes, with and without a 1.5 s font delay).
  - Desktop hero lines unchanged (1 line each). lint ✓ · build ✓
- Self-score: 4.5.
- Known issues: no Lighthouse; it isn't installed and installing packages is not allowed. Lab Web Vitals are measured instead (see 99-REPORT-FINAL.md).

## N-5 · Revert the globals.css cleanup · 02:39 · commit f4d9cd4
- Done:
  - `git revert` of a3052e0 as a new commit (no history rewrite). `globals.css` is byte-identical to `6fe424d` and stays so.
  - `DASHBOARD-BUGS.md` line numbers point at the original file again.
  - The list of removable rules moves to `99-REPORT-FINAL.md` as a follow-up for the dashboard team.
- Why: the director is right. Without a session, /os, /os/profile, /os/team and /portal render the login page, so my before/after comparison never covered the authenticated screens.
- Checks: lint ✓ · build ✓ · `git diff 6fe424d -- globals.css` empty ✓

## 5.4 · Phase 5 close: image warnings, capture · 02:54 · commit b7da382
- Done:
  - Division thumbs and panel frames get a positioned parent at every width, so the `fill` warning is gone on Home.
  - The first `/divisions` image, which is the LCP, loads eagerly.
- Files: `styles/public/sections.css`, `division-index.tsx`, `pages/divisions-page.tsx`.
- Checks:
  - lint ✓ · build ✓
  - `capture 05-phase5`:
    - `/os/login` pixel-identical to 00-before at 1440 and 390 ✓
    - 0 console warnings or errors outside the deliberate 404 routes.
    - Contact and careers forms: same payload keys, `language` follows the page.
    - Validation blocks the request in EN and AR.
  - The desktop division crossfade still works.
- Screenshots: `screenshots/05-phase5/`
- Self-score (Phase 5 overall): 4.5.
- Known issues: the AR 404 still logs the dev-only "script tag" message; production is clean.

## N-6.1 · About: journey photo strip · 02:57 · commit 648dadc
- Done:
  - Under the story timeline, which was text-only, three real journey photos (`journey/hackathon-01`, `faculty-02`, `hackathon-02`) form a staggered strip; the middle frame sits one step lower so the row reads as a sequence.
  - The photos are monochrome and regain colour on hover.
  - 390: a scroll-snap row that bleeds to the screen edge and starts at the inline start, so it mirrors in AR.
  - Alt text in EN and AR describes only what the photos show.
- Files: `pages/about-page.tsx`, `styles/public/pages.css`, `reveal.tsx`, both dictionaries.
- Checks: lint ✓ · build ✓ · 1440 EN and 390 AR visual ✓ · no overflow ✓
- Self-score: 4.5.

## N-6.2 · Divisions: overview index · 02:59 · commit 2d12ea0
- Done:
  - Under the intro, a 4×2 index (2×4 below 64em) shows all eight divisions: number, name and service line.
  - Each tile jumps to its block, landing below the sticky header (152 px). The name turns green on hover.
  - Tile content aligns to the top, so a wrapped line doesn't push its neighbours down (seen in AR at 390).
- Files: `pages/divisions-page.tsx`, `styles/public/pages.css`, `reveal.tsx`.
- Checks:
  - lint ✓ · build ✓
  - 1440 EN and 390 AR visual ✓ · the anchor jump works ✓ · no overflow ✓
  - AR "السحابة وDevOps" renders in the right order.
- Self-score: 4.5.

## N-6.3 · Case study: exploded product view · 03:01 · commit 398fcdd
- Done:
  - The middle of the page was a long run of text sections. The exploded view of the drone (`drone/drone-exploded-dark.jpg`) now closes the "Four agents" section as a framed 2:1 figure (4:3 on mobile) on black.
  - EN and AR alt text in `content/case-studies.ts` (`media.exploded`/`explodedAlt`).
- Checks: lint ✓ · build ✓ · 1440 EN and 390 AR visual ✓ · no overflow ✓
- Self-score: 4.

## N-6.4 · Team profile: sticky portrait · 03:03 · commit fecf23c
- Done:
  - The hero and the detail blocks now share one two-column layout. On desktop the portrait is sticky below the header while the head and the details scroll beside it, so the column under the photo is no longer empty.
  - Labels sit beside their content from 80em and stack below that.
  - Mobile order is unchanged.
  - AR: the LTR toolkit chips keep their order but start on the right, next to their label.
- Decision: the alternate portraits (`*-alt.webp`) are casual (a football jersey, a café) and would read as off-brand, so they are not used.
- Files: `pages/team-member-page.tsx`, `styles/public/pages.css`.
- Checks:
  - lint ✓ · build ✓
  - 1440 EN and AR: the photo stays at top 104 px after scrolling ✓
  - 390 EN and AR: not sticky, normal flow ✓ · no overflow ✓
- Self-score: 4.5.
- Known issues: in AR the line can wrap between the two words of an isolated Latin run, e.g. "SCAR | Drone". It is rare and left as is; a no-break space inside runs could overflow on mobile.

## N-6.5 · Contact: 2×2 directory · 03:05 · commit 8215a34
- Done:
  - "Who to ask about what" used auto-fill columns, so four people left an orphan row at 1440.
  - From 64em the title has its own column beside a 2×2 directory, with portraits at 5.5rem. Mobile stays a single list.
- Files: `pages/simple-pages.tsx`, `styles/public/pages.css`.
- Checks: lint ✓ · build ✓ · 1440 EN and AR, 390 AR ✓ · no overflow ✓
- Self-score: 4.5.

## N-6.6 · Careers: "Apply" jump · 03:06 · commit 9a9c32d
- Done:
  - On mobile the form came after the whole "Why SCAR" block and photo.
  - The intro now has a signal button with a down arrow, labelled with the existing `formHeading` (EN "Apply", AR "قدّموا الآن"). It jumps to `#apply`, landing 168 px from the top, below the header.
  - Otherwise the page is already balanced at 1440 (why + photo | form), so nothing else changes.
- Checks: lint ✓ · build ✓ · 1440 EN and 390 AR ✓ · jump verified ✓ · no overflow ✓
- Self-score: 4.

## 5.5–5.6 · Final performance and a11y fixes · 03:19 · commits a4080c8, 811391a
- 5.5:
  - On mobile the hero lead is the LCP element. It faded in from transparent after 0.8 s, so LCP trailed FCP by up to 1.1 s (3.0 s EN, 3.6 s AR).
  - The hero foot now only lifts (no fade) and starts with the headline at 0.35 s. LCP now equals FCP: about 1.8–1.95 s EN and 2.2–2.5 s AR, with 4× CPU and 1.6 Mbps.
- 5.6: on mobile the About journey strip is a swipe row. axe flagged it as a scrollable region keyboard users can't reach, so the list is now focusable.
- Checks:
  - lint ✓ · build ✓ · smoke 36/36 ✓
  - axe: 0 violations on 11 routes × EN/AR × 1440/390 (production) ✓
  - Final vitals table in 99-REPORT-FINAL.md.

## N-7 · Final QA and report · 03:46
- Done:
  - Lighthouse mobile on the production build (`next start -p 3001`), all runs recorded in the report:
    | Page | Perf | A11y | Best practices | SEO | Extra Perf runs |
    |---|---|---|---|---|---|
    | `/` | 91 | 100 | 100 | 100 | n/a |
    | `/ar` | 79 | 100 | 100 | 100 | 84, 80 |
    | `/about` | 85 | 100 | 100 | 100 | 95, 89 |
    | `/projects/scar-drone` | 92 | 100 | 100 | 100 | n/a |
    | `/contact` | 97 | 100 | 100 | 100 | n/a |
  - In-scope fix for TBT (809b135): no viewport prefetch for the logo or the language switch.
  - 68d50fa: the sticky profile portrait moved to a wrapper, clearing a `next/image` warning that the capture caught.
  - Server 3001 stopped; the owner's dev server on 3000 is still running.
  - `capture 99-final`: `/os/login` pixel-identical (1440 and 390); the only console messages are dev-only ones on the 404 routes.
  - `99-REPORT-FINAL.md` written for the owner.
- Known issues / needs director:
  - `/ar` Performance stays below 90 (79–84, cause TBT) and `/about` sits around 90.
  - The Lighthouse re-run after 809b135 was **blocked by the session's permission check**. I did not work around it, so the effect of 809b135 on the scores is not measured. The report gives the command to re-run it.

## A0 · Keep URLs out of bidi isolation · 09:51
- Done:
  - Verified the director's patch to `isolateLatin()` (`apps/web/src/i18n/config.ts`). URLs, emails, `tel:`/`mailto:`, paths and `#` anchors are now left byte-exact.
  - Scanned `href`, `src`, `srcset`, `poster` and `action` on 21 pages (all `/ar` pages, all 10 `/ar/team/*`, plus `/` and `/projects/scar-drone`): 0 attributes contain U+2066–U+2069.
  - New smoke test `arabic pages keep URLs out of bidi isolation` covers `/ar`, about, divisions, the case study, contact, careers and all 10 team profiles.
  - The test was checked against the unpatched file and fails as it should (it caught `⁦https⁩://⁦scar-drone.vercel.app/ar⁩`); with the patch it passes on desktop and mobile.
- Files: `src/i18n/config.ts` (director's patch), `tests/smoke.spec.ts`.
- Checks: lint ✓, build ✓, new test 2/2.
- Known issues: none.

## A1 · Numbers in Arabic read right to left · 09:55
- Done:
  - New helper `src/i18n/number.ts` (client-safe, types-only import):
    - `formatNumber(n, locale)` and `formatIndex(n, total, locale)`: EN `01 / 06`, AR `1 / 6`;
    - `indexDir(locale)`: `ltr` in EN; in AR no `dir`, so the label flows RTL with the current number on the right.
  - Every index now uses it:
    1. `SectionHead` `N / M` (Home, About, case study: 16 heads; `locale` is now a required prop).
    2. Section rail numbers (Home, About, case study, Divisions).
    3. Home "What you get" service numbers.
    4. Home division-index panel caption `N / 8`.
    5. About story timeline numbers.
    6. About "How a project runs" step numbers.
    7. Divisions overview tile numbers.
    8. Divisions block index `N / 8`.
    9. Case-study mission step numbers.
    10. Case-study status `3 / 6` (no longer LTR-isolated in AR).
    11. Team profile `N / 10`.
    12. 404 mark (no forced LTR in AR; it is symmetric).
  - The mobile menu shows no numbers, so nothing changed there.
  - Unchanged and still LTR-isolated: phone numbers, email, coordinates, years inside sentences, `©`.
- Files: `src/i18n/number.ts` (new); `section-head.tsx`, `section-rail.tsx`, `division-index.tsx`; `pages/home-page.tsx`, `about-page.tsx`, `divisions-page.tsx`, `case-study-page.tsx`, `team-member-page.tsx`, `not-found-page.tsx`.
- Checks: typecheck, lint and build ✓.
- Verified by eye on `/ar`, `/ar/about`, `/ar/divisions`, the case study, a team profile and the 404, at 1440 and 390. EN is unchanged (`01 / 08`).
- Screenshots: `screenshots/06-polish/a1/*_{1440,390}.png` (home-shead, home-services, home-dindex, home-rail, about-timeline, about-steps, div-jump, div-index, case-steps, case-status, team-index, 404, en-*).
- Known issues: the "السحابة وDevOps" join is visible in `div-jump_390`; it is fixed in B1.

## A2 · Light sections on inner pages · 10:04
- Done:
  - `.ps-light` now remaps the dark-surface tokens (`--ps-fg`, `--ps-fg-2`, `--ps-fg-3`, the line tokens, `--ps-signal` → `#167A06`, glow). Any component placed on paper reads correctly, with no per-component overrides.
    - Existing light sections are pixel-identical after the change: Home services and contact, About approach, case-study mission and the Contact directory, EN/AR at 1440/390. The two diffs were scroll and header capture offsets only.
    - The ink-button hover inside light sections keeps the bright line through a new `--ps-signal-lit` token.
  - Per page (hero and intro stay dark everywhere):
    - `/about`: "How we work" is light. Story is dark. "How a project runs" was already light. Recognition and team stay dark.
    - `/divisions`: the overview index sits on a full-width paper band, and every other division block is light (2, 4, 6, 8).
      - Full-bleed is done with a box-shadow spread plus `clip-path`, so there is no wrapper and no overflow.
      - Reveal now animates the block's children, so the paper doesn't slide.
    - `/projects`: the closing CTA band is light. `CtaBand` gained a `light` prop.
    - `/projects/scar-drone`: "Wireless leaks beyond the walls" (the problem) is light, along with the existing mission. The video hero, solution and agents stay dark.
    - `/team/[slug]`: the details (focus areas, background, role, toolkit, highlights, links) are a paper sheet below the dark intro. It is full-bleed on mobile, and the sticky portrait stays on dark.
    - `/contact` and `/careers`: the form sits on a paper panel, like Home contact, and is full-bleed on mobile. The Contact directory stays light.
    - `/insights`: the topics section is on paper. `/privacy`: the policy body is on paper.
- Files: `styles/public/tokens.css`, `base.css`, `pages.css` (new A2 block); `page-parts.tsx`, `reveal.tsx`; `pages/about-page.tsx`, `case-study-page.tsx`, `divisions-page.tsx`, `projects-page.tsx`, `team-member-page.tsx`, `simple-pages.tsx`.
- Checks:
  - lint and build ✓.
  - axe (WCAG 2.1 AA plus best practices): 0 violations on 10 routes × EN/AR × 1440/390.
  - No horizontal overflow on any captured page.
  - The focus ring on paper is `#167A06` (the existing `.ps-light :focus-visible` rule).
- Screenshots: `screenshots/06-polish/a2/<page>_{1440,390}.png` (about, divisions, projects, projects_scar-drone, team_omar-khalifa, contact, careers, insights, privacy, ar_divisions, ar_contact, ar_team_omar-khalifa).
- Known issues: the section rail still draws its dark box over paper; that is fixed in A3.

## A3 · Section rail and header adapt to light sections · 10:12
- Done:
  - Every full-width surface declares itself where it is rendered:
    - `data-surface="dark" | "light"` on every `<section>` (literal, or computed from `light` in `CtaBand`), the divisions overview band, each division block (`i % 2`) and the footer;
    - new light sections get it the same way.
  - New client `SurfaceWatch` (mounted in `PublicShell`):
    - one passive scroll/resize listener, throttled to one frame;
    - each frame it measures the surfaces once, then gives every `[data-surface-probe]` element the surface under its middle (innermost wins, by vertical range, so the shadow-drawn full-bleed paper counts);
    - probes are the header, the rail and each rail item.
  - Rail on light: no box (no background or blur).
    - Numbers are quiet ink: new token `--ps-on-paper-3`, ink at 60 %, about 5.2:1, instead of the requested ~45 %, which would fail AA for 12 px text.
    - The current number is full ink; the marker is `#167A06` through the remapped `--ps-signal`.
  - Rail at a boundary: the rail's middle decides the box, and each item takes its own surface once the box is gone. Without this, a rail straddling dark/light turned ink-on-image and its top numbers disappeared (seen and fixed).
  - Header over light:
    - when scrolled, paper glass `rgba(245,245,245,.86)` with ink nav and logo, instead of a grey smoked bar;
    - the logo chevron and nav marker are deep green; the CTA becomes the ink button used on light sections;
    - the mobile menu button lines and border follow the tokens.
  - There is no fixed back-to-top (it's a footer link); the mobile menu is its own ink sheet.
  - Colours cross-fade over 250 ms (`color`, `fill`, `background-color`, `backdrop-filter`); the existing global reduced-motion rule makes this instant.
  - Light tokens now live in one selector: `:is(.ps-light, .ps-header[data-surface=light], .ps-rail[data-surface=light] li[data-surface=light])`. The focus ring is deep green in all three.
- Files: `components/public/surface-watch.tsx` (new); `public-shell.tsx`, `site-header.tsx`, `section-rail.tsx`, `page-parts.tsx`, `site-footer.tsx`; `pages/*.tsx` (data-surface); `styles/public/tokens.css`, `base.css`, `sections.css`, `shell.css`.
- Checks:
  - lint and build ✓; smoke tests 38/38 (desktop and mobile).
  - Probe states logged while scrolling dark → light → dark on Home, About, Divisions and the case study, EN and AR at 1440.
- Screenshots: `screenshots/06-polish/a3/`
  - `<page>_light_before.png` / `<page>_light_after.png`: grey rail box and smoked header → no box and paper header;
  - `<page>_boundary_after.png`: rail straddling a boundary;
  - pages: home, about, divisions, projects_scar-drone and the `ar_*` versions;
  - `home_390_light_after.png`: mobile header over paper.
- Known issues: a rail number sitting exactly on the boundary line takes one surface (the one under its middle).

## B1 (N-8.1) · Arabic "و" glued to Latin words · 10:17
- Done:
  - `content/divisions.ts`: "السحابة وDevOps" → "DevOps والسحابة" (service title on Home "What you get", the divisions overview tile and the block), and "النشر وDevOps" → "DevOps والنشر" (Cloud capabilities).
  - The search for every other `و` glued to a Latin word found:
    - `وGPS` and `وBluetooth` ×2 in the case study;
    - `وC++` ×3 and `وn8n` in team bios;
    - eight `وAI`/`وCyber`/… in the AR `/divisions` meta description.
  - General fix in `isolateLatin()`: a standalone `و` directly before a Latin run gets a no-break space (`و GPS`, `و C++`). It no longer touches the Latin glyphs, and the line can't break between them. It applies to all current and future content.
  - The meta description was given the same `\u00a0`.
  - "بـGPS" (tatweel) was left as it is, which is standard Arabic usage.
  - Verified with DOM ranges, not by reading screenshots:
    - `/ar/divisions`: "DevOps" sits right of "والسحابة";
    - Omar's tagline: `و` sits right of `C++`, and C, +, + run left to right.
- Files: `src/content/divisions.ts`, `src/i18n/config.ts`, `src/i18n/dictionaries/ar.ts`.
- Checks: lint ✓, build ✓; the URL bidi test from A0 still applies (URLs return early, before this rule).
- Screenshots: `screenshots/06-polish/b1/` (jump-cloud, cloud-caps, home-service-cloud, case-stack, omar-tagline, mostafa-body).
- Known issues: none.

## B2 (N-8.2) · Footer wordmark glow −40 % · 10:19
- Done:
  - The lit triangle in the footer wordmark is about 40 % quieter:
    - path `opacity: 0.6`;
    - glow changed from `drop-shadow(0 0 1.2vw α .45)` to `drop-shadow(0 0 0.7vw α .27)`.
  - The hero triangle is now clearly the strongest green on the page; the footer chevron reads as an echo of it.
- Files: `styles/public/shell.css`.
- Checks: lint and build ✓.
- Screenshots: `screenshots/06-polish/b2/footer-mark_{1440,390}_{before,after}.png`, plus `cmp_{1440,390}.png` (before on top, after below).
- Known issues: none.

## B3 (N-8.3) · `/ar` performance · 10:45
- Lighthouse mobile, production build (`next start -p 3001`), Performance / Accessibility / Best practices / SEO. The machine is noisy (the owner's dev server runs on 3000), so the after state was run 3 times per page:

  | Page | Before (8e5ff4b, 1 run) | After (3 runs) | TBT after |
  |---|---|---|---|
  | `/ar` | **71** / 100 / 100 / 100, TBT 1410 ms | **82, 88, 86** / 100 / 100 / 100 | 700, 470, 550 ms |
  | `/` | **80** / 100 / 100 / 100, TBT 770 ms | **94, 95, 90** / 100 / 100 / 100 | 270, 240, 400 ms |

  - For reference, the night run (N-7) gave `/ar` 79, 84, 80 and `/` 91.
  - LCP is 1.1 s and CLS 0 everywhere, before and after.
- Done:
  1. **`content-visibility: auto`** on `.ps-main > .ps-section` (`contain-intrinsic-size: auto 56rem`). Off-screen sections skip style and layout until they come near.
     - Lighthouse Style & Layout fell from about 2.5 s to 1.2–1.7 s (4× CPU), and the first document long task from 560 ms to about 250 ms.
     - Print and full-page captures force sections visible: an `@media print` rule, and `capture.mjs` `settle()`.
     - Full pages are pixel-identical to the A2 captures apart from the B1/B2 changes.
  2. **Reveal, rail and surface watcher deferred to idle** (new `when-idle.ts`: `requestIdleCallback` with a 1.5 s timeout, falling back to `setTimeout`).
  3. **Reveal no longer forces layout.**
     - The IntersectionObserver's first report decides: items on screen or scrolled past are left alone; items below the fold (including those in unrendered sections, which report an empty box) are hidden off screen and fade in on arrival.
     - Checked on `/`, `/ar` (390), `/about` and `/ar/divisions`: 0 hidden items in view; every armed item revealed after scrolling (38, 38, 27, 25).
  4. Checked for hydrated components that could be server components:
     - the client components are the header and menu, forms, the division index (hover state), rail, reveal, surface watcher, ambient video, `html-lang` and the language link;
     - each needs the browser, and converting them would not reduce hydration of the server-rendered tree, so none were changed.
- Files: `components/public/when-idle.ts` (new), `reveal.tsx`, `section-rail.tsx`, `surface-watch.tsx`; `styles/public/base.css`; `scripts/capture.mjs`.
- Checks: lint ✓, build ✓, smoke tests 38/38. Server 3001 stopped; the owner's dev server on 3000 is still running.
- Known issues / needs director:
  - `/ar` is still just under 90 (median 86). What remains is React hydration (`1bd05…`, about 250–320 ms tasks) and a second document layout on `/ar`, most likely when Alexandria swaps in.
    - `app/layout.tsx` loads Alexandria with `preload: false` because the root layout is shared and English pages don't use it.
    - Preloading it would likely remove that relayout on `/ar`, but English pages would download it too. That trade-off is the director's call; not changed.
  - Raw Lighthouse JSON is not committed (5 MB); it was kept locally.

## B4 (N-8.4) · Skip link only on keyboard focus · 10:47
- Finding: in `99-final/home_en_390.png` the link was not focused. That full-page capture also pushes the fixed header about 65 px down: it paints the area above the viewport, where the parked link (`translateY(-200%)`, fully opaque) sat. A capture artefact, but it exposed two real weaknesses:
  - the link was opaque while parked;
  - it was revealed on any `:focus`, not just keyboard focus.
- Done: the parked link is now `opacity: 0` and `pointer-events: none`, and only `:focus-visible` brings it in (opacity 1, slides down).
- Verified at 390 and 1440 on `/`:
  - at rest: `top −88`, opacity 0;
  - after a mouse click: still hidden;
  - first Tab: `top 16`, opacity 1, focused, with the deep-green ring;
  - Enter moves focus to `main`.
  - Programmatic focus before any pointer use also shows it; that is Chromium's `:focus-visible` rule.
- Files: `styles/public/base.css`.
- Checks: lint and build ✓.
- Screenshots: `screenshots/06-polish/b4/skip_tab_{390,1440}.png` and `skip_top.png` (crop of the night-run artefact).
- Known issues: none.

## Polish · Final capture `06-polish` · 10:55
- `node scripts/capture.mjs 06-polish`: every public page, EN/AR × 1440/390, plus the menu, form states and keyboard focus.
  - No horizontal overflow; no console errors on any page except the dev-only 404 messages already known from the night run.
- `/os/login` is pixel-identical to `00-before` at 1440 and 390.
  - The first 1440 capture caught the Next.js dev indicator showing "Compiling…" in the corner, because the dev server was recompiling after the production builds. It was re-captured once compiled (identical); the artefact is kept as `os-login_1440_dev-compiling.png`.
- `globals.css` is byte-identical to `6fe424d`. No dashboard, API, infra or package files were touched, and nothing was pushed.
- The skip link no longer appears in `home_en_390.png` (B4).
- Commits:
  - A0 c8a512e · A1 09aa315 · A2 8d20ddc · A3 3c68d5b
  - B1 042fafe · B2 8e5ff4b · B3 c38cf7c · B4 f707160
- Open for the director:
  - `/ar` Lighthouse Performance median 86 (82–88). Next lever: preloading Alexandria, which also costs English pages (see B3).
  - The rail's light numbers use ink at 60 % rather than 45 %, to keep AA at 12 px (see A3).
