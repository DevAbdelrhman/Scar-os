# SCAR GROUP website redesign: final report

**Branch:** `fix/public-site-frontend` · **Range:** `6fe424d..HEAD` (one commit per step, none pushed) · **Date:** 5 December 2026

---

## In one minute

- The public website has been rebuilt in black and white, with SCAR green used only for highlights. It now matches the standard set in the brief, at desktop (1440 px) and phone (390 px) sizes.
- **Every public page now exists in Arabic** at `/ar/...`. The Arabic pages are fully right-to-left, use the Alexandria font, and have no stray English apart from brand and tool names.
- Every page now uses real SCAR imagery: the triangle-building hero, the eight division images, team portraits, hackathon photos and the SCAR Drone renders.
- The forms send the **same data to the same addresses** as before. The `language` field now follows the page.
- The **team login page (`/os/login`) is pixel-identical** to the original, and no dashboard code or dashboard styles were changed.
- Nothing has been pushed or merged. You review first.

---

## What changed, page by page

| Page | What you will notice |
|---|---|
| **Home** `/` · `/ar` | Full-screen hero: the concrete building with a glowing green triangle, which is traced and lights up on load. Below it:<ul><li>a strip of key facts;</li><li>"What you get", an eight-service index; each item opens the contact form with that service preselected;</li><li>"Who delivers it", a division list where pointing at a row shows that division's image beside it;</li><li>the SCAR Drone feature, the team grid and a contact form.</li></ul>The footer ends with a large outlined SCAR logo. |
| **About** `/about` | Large architectural image, then:<ul><li>"How we work";</li><li>a four-step story timeline, now followed by a strip of three real photos from the hackathon journey;</li><li>"How a project runs";</li><li>the TechHackathon recognition, with the photo and the facts;</li><li>the full team.</li></ul> |
| **Divisions** `/divisions` | A new overview index shows all eight divisions at a glance; each tile jumps to its section. Every division then has its own image, a description, what it delivers, related work and a "Discuss a … project" button. |
| **Projects** `/projects` | Lists the case studies. Approved projects from the API appear automatically. If the API is unreachable, the page still shows SCAR Drone. |
| **SCAR Drone case study** `/projects/scar-drone` | Video hero, project facts, then:<ul><li>problem, solution and the four agents, closed by an exploded product view of the drone;</li><li>the six-step mission;</li><li>"Strictly defensive";</li><li>current status (3 of 6 milestones achieved);</li><li>the people who built it.</li></ul> |
| **Team profiles** `/team/<name>` | New: one page for each of the ten team members. On desktop the portrait stays in view while focus areas, background, role, tools, highlights and links scroll beside it. |
| **Insights** `/insights` | An honest "on their way" page listing the topics you will write about. No invented articles. |
| **Contact** `/contact` | The form beside phone, WhatsApp, email and location. "Who to ask about what" is now a tidy 2×2 directory of the four contact people. |
| **Careers** `/careers` | "Why SCAR", a photo and the application form. A new "Apply" button at the top jumps straight to the form, which matters on phones. |
| **Privacy** `/privacy` | New page explaining what the two forms collect and why. |
| **Not found (404)** | A branded "Signal lost." page in both languages, with links back. |
| **Everywhere** | <ul><li>New header and a full-screen mobile menu (Esc closes it; focus and scroll are handled properly).</li><li>Language switch.</li><li>Subtle fade-in as sections enter view; switched off for people who ask for reduced motion.</li><li>Branded share images for links posted to WhatsApp, LinkedIn or X, one per language.</li><li>A sitemap that lists both languages.</li></ul> |

---

## Before / after screenshots

The screenshots are produced locally by `apps/web/scripts/capture.mjs`. They are **not committed** (the folder is git-ignored); regenerate them with `node scripts/capture.mjs <name>` from `apps/web`. Paths are relative to `docs/redesign/`.

| Page | Before (`00-before`) | After (`99-final`) |
|---|---|---|
| Home, desktop | `screenshots/00-before/home_en_1440.png` | `screenshots/99-final/home_en_1440.png` |
| Home, phone | `screenshots/00-before/home_en_390.png` | `screenshots/99-final/home_en_390.png` |
| Home, Arabic desktop | `screenshots/00-before/home_ar_1440.png` | `screenshots/99-final/home_ar_1440.png` |
| Home, Arabic phone | `screenshots/00-before/home_ar_390.png` | `screenshots/99-final/home_ar_390.png` |
| About | `screenshots/00-before/about_en_1440.png` | `screenshots/99-final/about_en_1440.png` (AR: `about_ar_1440.png`) |
| Divisions | `screenshots/00-before/divisions_en_1440.png` | `screenshots/99-final/divisions_en_1440.png` |
| Projects | `screenshots/00-before/projects_en_1440.png` | `screenshots/99-final/projects_en_1440.png` |
| SCAR Drone case study | `screenshots/00-before/case-study_en_1440.png` | `screenshots/99-final/case-study_en_1440.png` |
| Insights | `screenshots/00-before/insights_en_1440.png` | `screenshots/99-final/insights_en_1440.png` |
| Contact | `screenshots/00-before/contact_en_1440.png` | `screenshots/99-final/contact_en_1440.png` |
| Careers | `screenshots/00-before/careers_en_1440.png` | `screenshots/99-final/careers_en_1440.png` |
| 404 | `screenshots/00-before/404_en_1440.png` | `screenshots/99-final/404_en_1440.png` |
| Mobile menu | `screenshots/00-before/home_menu-open_en_390.png` | `screenshots/99-final/home_menu-open_en_390.png` |
| Team login (must not change) | `screenshots/00-before/os-login_1440.png` | `screenshots/99-final/os-login_1440.png`: **pixel-identical** (also at 390) |
| Team profile (new) | n/a | `screenshots/99-final/team-member_en_1440.png` |
| Privacy (new) | n/a | `screenshots/99-final/privacy_en_1440.png` |

Every page is also captured at 390 px and in Arabic (`*_ar_*`), together with the form states (`*_form-error_*`, `*_form-loading_*`, `*_form-success_*`).

---

## Quality checks

### Lighthouse (mobile, production build, `next start -p 3001`)

Scores are Performance / Accessibility / Best practices / SEO. All runs are listed; none were picked as "best of".

| Page | First run | Extra Performance-only runs | Key metrics (first run) |
|---|---|---|---|
| `/` | **91** / 100 / 100 / 100 | n/a | LCP 1.4 s · TBT 240 ms · CLS 0 |
| `/ar` | **79** / 100 / 100 / 100 | 84, 80 | LCP 1.2 s · TBT 900 ms · CLS 0 |
| `/about` | **85** / 100 / 100 / 100 | 95, 89 | LCP 1.6 s · TBT 560 ms · CLS 0 |
| `/projects/scar-drone` | **92** / 100 / 100 / 100 | n/a | LCP 2.1 s · TBT 290 ms · CLS 0 |
| `/contact` | **97** / 100 / 100 / 100 | n/a | LCP 1.1 s · TBT 200 ms · CLS 0 |

- Accessibility, best practices and SEO score 100 on every page tested.
- Loading speed (LCP) and layout stability (CLS) are good everywhere. The only weak metric is **Total Blocking Time** (TBT): main-thread work while the page starts up.
  - It is mostly the Next.js/React runtime and route prefetching. On `/ar` it is also the cost of laying out Arabic text.
  - `/about` moves around 90 from run to run (85, 95, 89). `/ar` stays below 90 (79–84).
- After these runs I made one fix aimed at TBT (commit `809b135`). The logo and the language switch no longer prefetch pages in the background; this removed three needless prefetches on `/ar`, including the page prefetching itself. Two smaller changes followed (`68d50fa`, a warning fix, and this report).
- **Not re-measured:** a Lighthouse re-run after that fix was blocked by a permission check in this session, so the effect on the scores is not measured. To check it yourself, from `apps/web`:
  ```
  npm run build
  npx next start -p 3001
  npx lighthouse http://localhost:3001/ar --only-categories=performance --chrome-flags="--headless=new"
  ```

### Lab Web Vitals (production build, measured with Playwright)

Mobile settings are 390 px, 4× CPU slowdown, 150 ms latency and 1.6 Mbps. Desktop is unthrottled. TBT here is an approximation: long-task time over 50 ms.

| Profile | Route | FCP ms | LCP ms (element) | CLS | TBT* ms | Transfer KB |
|---|---|---|---|---|---|---|
| mobile | `/` | 1952 | 1952 (p.ps-lead) | 0.000 | ~703 | 554 |
| mobile | `/ar` | 2272 | 2272 (p.ps-lead) | 0.000 | ~1238 | 591 |
| mobile | `/about` | 1684 | 1704 (img) | 0.000 | ~660 | 381 |
| mobile | `/divisions` | 1680 | 1680 (p.ps-lead) | 0.000 | ~627 | 368 |
| mobile | `/projects/scar-drone` | 2076 | 2160 (video) | 0.000 | ~1087 | 393 |
| mobile | `/team/omar-khalifa` | 1596 | 1596 (img) | 0.000 | ~721 | 356 |
| mobile | `/contact` | 1716 | 1716 (p.ps-lead) | 0.000 | ~638 | 335 |
| mobile | `/careers` | 1044 | 1044 (p.ps-lead) | 0.000 | ~368 | 389 |
| desktop | `/` | 480 | 480 (p.ps-lead) | 0.018 | ~352 | 526 |
| desktop | `/ar` | 540 | 540 (p.ps-lead) | 0.019 | ~558 | 563 |
| desktop | `/about` | 396 | 396 (img) | 0.000 | ~62 | 439 |
| desktop | `/divisions` | 368 | 368 (h1) | 0.000 | ~76 | 461 |
| desktop | `/projects/scar-drone` | 400 | 400 (video) | 0.000 | ~39 | 1024 |
| desktop | `/team/omar-khalifa` | 352 | 368 (img) | 0.000 | ~65 | 385 |
| desktop | `/contact` | 312 | 312 (h1) | 0.000 | ~30 | 399 |
| desktop | `/careers` | 296 | 296 (h1) | 0.000 | ~22 | 398 |

Two fixes during Phase 5 brought these numbers down:
- **Layout shift on first visit** fell from 0.115 to at most 0.024. The fallback font is now matched to Sora's metrics, and the hero title width no longer depends on which font has loaded.
- **Phone LCP** fell from 3.0 s to 1.8–2.0 s (EN) and from 3.6 s to 2.2–2.5 s (AR). The hero text no longer starts invisible.

### Other checks (all passing at the end of the run)

- **Accessibility (axe-core, WCAG 2.1 AA plus best practices):** 0 violations on 11 routes × EN/AR × 1440/390, on the production build.
  - Keyboard focus rings are green on dark surfaces and `#167A06` on light ones.
  - The mobile menu traps focus, closes on Esc, restores focus and locks scrolling.
  - Reduced motion turns off every animation.
- **Automated smoke tests** (`apps/web/tests/smoke.spec.ts`): 36/36 pass on desktop and mobile. They cover:
  - every page in both languages (status 200, one main heading, no sideways scrolling);
  - the 404 pages;
  - the mobile menu;
  - form validation and the unchanged form data;
  - the sitemap.
- **Forms:** the contact and careers forms post to the same endpoints with the same fields (`name, email, company, phone, service, message, website` (honeypot), `language`, plus `consent` on careers). `language` is `ar` on Arabic pages. Empty required fields are caught before anything is sent, in both languages.
- **No sideways scrolling** at 375, 390 or 1440 px on any page, in either language.
- **Dashboard untouched:**
  - `/os/login` is pixel-identical to the original at 1440 and 390.
  - `globals.css` is byte-identical to `6fe424d`.
  - No file under `app/os`, `app/portal`, the API, infra or package files was changed.

---

## What still needs you

1. **Approve the content.** All copy, both languages, comes from the brief, the earlier site and the team data; nothing was invented. Please read it, especially:
   - the Arabic: a native read-through of `/ar` is worth an hour;
   - the image descriptions (alt text);
   - the "Who to ask about what" topics on Contact.
2. **Real case studies.** Only SCAR Drone is published. Approved client projects appear on `/projects` automatically once the API returns them (`GET /api/v1/public/case-studies?language=`). The site reads that API through the `API_UPSTREAM` setting, which defaults to `http://127.0.0.1:8000`.
3. **Social and contact links are placeholders.** Website, LinkedIn, GitHub, email, Facebook, Instagram, X and TikTok are drawn in the design but **deliberately not clickable** until you confirm the real accounts. Only the phone and WhatsApp work today.
   - To activate a channel, remove `pending: true` from it in `apps/web/src/content/company.ts`.
4. **The forms need the API running.**
   - Contact and careers submissions go to `POST /api/v1/public/leads` and `POST /api/v1/public/careers` on the backend. Without it, the forms show their error state ("couldn't send"), as designed.
   - Careers does not accept file uploads; applicants share a portfolio link instead.
5. **Insights** is an honest "coming soon" page until there are articles to publish.
6. **Second portraits.** The team folder has a casual second photo for most people (`*-alt.webp`). They were left out as off-brand. Send formal alternates if you want them used.
7. **Share images.** `apps/web/public/images/scar/og-en.jpg` and `og-ar.jpg` are what people see when the site is shared. Check that you like them.

---

## Follow-ups for the dashboard team (not done, by design)

- **`docs/redesign/DASHBOARD-BUGS.md`** lists two existing dashboard bugs, both left as they are:
  - the login logo triangle shows magenta instead of green (`globals.css:439`);
  - Arabic dashboard rows are reversed twice (`globals.css:844–845`).
- **Unused public styles in `globals.css`.**
  - About 470 lines of rules that only the old public site used: 401 selectors over 69 class names, such as `.public-page`, `.public-footer*`, `.hero-art`, `.orbit*`, `.service-card`, `.department-*`, `.case-study-*`, `.contact-*` and `.team-card`. They are harmless, because the new site doesn't use those classes.
  - A removal was prepared (commit `a3052e0`) and then **reverted** (`f4d9cd4`, director note N-5). Without a login, the dashboard screens could not be checked.
  - The exact list is preserved in that commit: `git show a3052e0 -- apps/web/src/app/globals.css`. The dashboard team can apply it after checking the logged-in screens.

---

## Known limitations

- **`/ar` Lighthouse Performance stays below 90 (79–84).** TBT is the cause; LCP and CLS are good. Further gains would mean less JavaScript on the page: fewer client components, or turning off prefetching more widely. That is a trade-off for you to decide.
- **Arabic line breaks.** In rare cases a line can break between the two words of a Latin name, such as "SCAR | Drone".
- **Dev-only messages.**
  - On the 404 routes the dev server logs a "script tag" warning and a React performance-measure error. Neither appears in production, where the 404 pages are clean.
- **Page-to-page View Transitions**, an optional idea in the brief, were not built.
- **Social icons.** The platform icons were drawn by hand to match the brand set. Compare them with the official marks before launch.

---

## How to review

1. **See the commits:**
   ```
   git log --oneline 6fe424d..HEAD
   ```
   Each step has its own commit, and `docs/redesign/LOG.md` explains each one: what changed, files, checks and known issues.
2. **Run the site:**
   ```
   cd apps/web
   npm run dev
   ```
3. **Open these pages** at full width and with the browser narrowed to phone size:
   - English: http://localhost:3000/ · /about · /divisions · /projects · /projects/scar-drone · /team/abdelrhman-elshnawy · /insights · /contact · /careers · /privacy · /does-not-exist
   - Arabic: http://localhost:3000/ar · /ar/about · /ar/divisions · /ar/projects/scar-drone · /ar/team/omar-khalifa · /ar/contact · /ar/careers
   - Unchanged: http://localhost:3000/os/login
4. **Optional checks:**
   - `npm run lint` and `npm run build` from the repo root (both pass).
   - `npx playwright test` from `apps/web` (36/36).
   - `node scripts/capture.mjs <name>` from `apps/web` regenerates all screenshots.
5. **Nothing was pushed and no pull request was opened.** When you're happy, push the `fix/public-site-frontend` branch and open the PR yourself.
