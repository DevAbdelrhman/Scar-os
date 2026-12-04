# 02 — REPORT: Public site audit (Phase 0)

Task: `01-TASK-AUDIT.md`. No product code was changed. Files created or edited by this task:
- `apps/web/scripts/capture.mjs`: reusable capture script. Run `node scripts/capture.mjs <phase> [baseUrl]` from `apps/web`.
- `docs/redesign/02-REPORT-AUDIT.md` (this file)
- `docs/redesign/screenshots/00-before/*.png` plus `report.json`, which holds the raw console, network, lang/dir, overflow, font and form-payload data.
- `.gitignore`: one line added, `docs/redesign/screenshots/`

Nothing was committed. Screenshots are 1440×900 and 390×844, full page. The round "N" badge at the bottom left of every capture is the Next.js dev indicator. It is not part of the product.

---

## 1. Summary

The site builds and lints clean. It already has a usable monochrome-plus-green identity and good architectural photography. It is not premium and not bilingual. Only Home and Careers have a language toggle, and it resets on every navigation. The whole public site is client-rendered, and its CSS is tangled with the dashboard's.

**Top 10 problems, ranked**
1. **The bilingual setup is broken.** Only `/` and `/careers` can switch language. The state is per-component `useState("en")`, so it is lost on every navigation and reload. `<html lang/dir>` never changes (it stays `en/ltr` even in Arabic), and about 60% of the strings are English only.
2. **There is no Arabic typeface.** Arabic renders in the system fallback (Arial on Windows, measured through CDP). Latin-tuned negative tracking and uppercase or tracked labels are applied to Arabic too.
3. **The 404 page is visually broken.** The logo is dark-on-dark, so only the green triangle shows. The "Return home" button is a black box on a black page. There is no header or footer.
4. **The mobile header overflows on Home at 390 px.** The page is 405 px wide, so there is horizontal scroll and the menu button is clipped. The CTA wraps onto two lines. The mobile menu has no Escape key, no focus trap and no scroll lock.
5. **A canonical bug hurts SEO.** The root layout sets `alternates.canonical: "/"`, so every page, including `/about`, declares `https://scar-group.com` as its canonical URL. Metadata is English only, there is no `og:image`, an unknown case study returns HTTP 200 (a soft 404), and every case study has the title "Project".
6. **The public site is fully client-rendered.** `public-site.tsx` and `public-home.tsx` are `"use client"`, so static marketing copy ships as JS. The hero image is a CSS `background` (not `next/image`) and is the page's LCP. LCP warnings appear on About, Projects and Insights.
7. **Public and dashboard CSS are entangled.** `globals.css` has 2,641 lines and 1,134 rules: 369 public-only, 560 dashboard-only, 165 shared and 18 dead. There are 4 `:root` blocks, and `.button-primary` is defined 11 times. Careers reuses the client-portal classes (`portal-card`, `portal-form`).
8. **Content is duplicated and some CTAs mislead.** The same 8 disciplines appear three times with different copy: Services, Departments and the Divisions page. There are two different contact forms. "Start a project" links to `/projects`. "Explore our work" links to `/divisions`. The careers line says "send a note through the project form" but links to `/careers`.
9. **Empty states and placeholders look unfinished.** Projects and Insights are empty. The Home "Selected work" section is just a stock image and a mislabeled button. Team cards have no photos and repeat "SCAR GROUP" under every name. When the API is down, Projects says "stories will appear here", which looks the same as having no stories.
10. **Accessibility gaps.** Header and footer are inside `<main>`, so there are no banner or contentinfo landmarks, and there is no skip link. 81 text elements on Home are 8–10 px. Small grey labels measure 3.9–4.4:1 contrast. The neon focus ring on white measures 1.36:1. The dashboard `PreferencesButton` in the public header overwrites `<html lang/dir>` from the OS preference.

---

## 2. Site map

All public pages render `PublicHeader` and `PublicFooter` from `src/components/public-site.tsx` inside their own `<main>`. Only `not-found.tsx` does not.

| Route | Page file | Component | Sections (in order) | Data source | API calls | Interactive elements |
|---|---|---|---|---|---|---|
| `/` | `app/page.tsx` | `PublicHome` (`public-home.tsx:80`) | Header → Hero (`:121`) → Trust strip (`:131`) → About (`:133`) → Services ×8 (`:141`) → Departments ×8 (`:146`) → Selected work (`:151`) → Team ×10 (`:158`) → Contact form (`:163`) → Footer | Hardcoded `copy.en/ar` (`:35–78`), `departments` (`:11`), `team` (`:22`, EN only); case studies from API | `GET /api/v1/public/case-studies?language=${language}` (`:89`), refetched on toggle; `POST /api/v1/public/leads` (`:102`) with `language` | Lang toggle, prefs popover, nav, mobile menu, 2 hero CTAs, "Start a project" (→ `/projects`), careers link, lead form + honeypot |
| `/about` | `app/about/page.tsx` | `PublicAboutPage` (`public-site.tsx:110`) | Header → PageIntro "01" → Image + "How we work" → Statement band → Approach (3 steps) → People (text only) → Footer | Hardcoded EN | none | Nav, menu, prefs, "Meet our divisions" |
| `/divisions` | `app/divisions/page.tsx` | `PublicDivisionsPage` (`:130`) | Header → PageIntro "02" → 8 division rows → CTA band → Footer | `divisions` const (`:27`, EN) | none | Per-row ↗ icon link (→ `/contact`), CTA |
| `/projects` | `app/projects/page.tsx` | `PublicProjectsPage` (`:144`) | Header → PageIntro "03" → Project rows / empty state → Full-bleed server-room image → Footer | API | `GET …case-studies?language=en` (hardcoded, `:149`) | Project rows → `/projects/[slug]` |
| `/projects/[slug]` | `app/projects/[slug]/page.tsx` | `PublicCaseStudyPage` (`:170`) | Header → PageIntro (title/summary) → Body (single `<p>`) → Image → Footer; or "Loading…/Not found" | API (fetches the whole list, filters client-side) | `GET …case-studies?language=en` (`:174`) | Back link |
| `/insights` | `app/insights/page.tsx` | `PublicInsightsPage` (`:183`) | Header → PageIntro "04" → Image + "No published articles yet" → Footer | Hardcoded | none | "Talk with our team" |
| `/contact` | `app/contact/page.tsx` | `PublicContactPage` (`:194`) | Header → Intro + careers link / Lead form → Footer | Hardcoded EN | `POST /api/v1/public/leads` with `language: "en"` hardcoded (`:204`) | Lead form (6 fields + honeypot), careers link |
| `/careers` | `app/careers/page.tsx` | `CareerApplicationForm` (`career-application-form.tsx:19`) | Header → Intro → Application form → Footer | `copy.en/ar` (`:6–17`) | `POST /api/v1/public/careers` with `language`, `consent` boolean (`:32–35`) | Lang toggle, form (6 fields + consent + honeypot) |
| 404 | `app/not-found.tsx` | inline | Logo → "404" → Title → Text → "Return home" | Hardcoded EN | none | Return home |
| Header | `public-site.tsx:38–73` | `PublicHeader` | Logo, 6 nav links, mobile button (`☰/×`), `PreferencesButton`, lang toggle (only if `onToggleLanguage` is passed), CTA | `navigation` (`:18`) + `labels` prop | — | Toggle shown only on `/` and `/careers` |
| Mobile menu | `public-site.tsx:54–65` + CSS `globals.css:634–636` | same | Drop-down panel under the header (not an overlay) | — | — | Click toggle only. Links close it. No Esc, focus trap, scroll lock, CTA or language switch |
| Footer | `public-site.tsx:75–97` | `PublicFooter` | Brand + tagline / Explore / Discover (incl. "Team access" → `/os/login`) / "Have a project in mind?" / © + "Back to top" | Hardcoded EN, no props | — | Links |

Also public: `sitemap.ts` (7 paths, no alternates), `robots.ts` (disallows `/os/`, `/portal/`, `/api/`), `manifest.ts` (EN).

---

## 3. Health checks

### Lint: `npm run lint` (repo root)
**0 errors, 0 warnings.** (ESLint 9, `eslint-config-next` core-web-vitals + typescript.)

### Build: `npm run build` (repo root)
**Success.** Next.js 16.4.6 (Turbopack), compiled in 20.6 s, TypeScript passed, 17 routes. Every public route is static (`○`) except `/projects/[slug]` (`ƒ`). No warnings. Build ran concurrently with the user's dev server; Next 16 writes dev output to `.next/dev`, so the two don't collide.

### Browser console, per page (dev server; details in `screenshots/00-before/report.json`)
The backend is not running locally. `127.0.0.1:8000` refuses connections, so the `/api` rewrite returns 500.

| Page | Console errors / warnings | Failed requests |
|---|---|---|
| `/` | 3–5 × "Failed to load resource: 500" | `GET case-studies?language=en` ×2 (StrictMode double effect in dev) and `?language=ar` on toggle |
| `/about` | warning: `concrete-atrium.png` detected as LCP, add `loading="eager"` | — |
| `/divisions` | — | — |
| `/projects` | 2 × 500; LCP warning for `server-room.png` | `case-studies?language=en` ×2 |
| `/projects/[slug]` | 2 × 500 | `case-studies?language=en` ×2 |
| `/insights` | LCP warning for `coast-texture.png` (mobile) | — |
| `/contact`, `/careers` | — | — |
| 404 | expected 404 document | — |

No `pageerror`s, hydration errors or React warnings were observed. Lighthouse was not run in this task. I propose recording a baseline against `next build && next start` at the start of Phase 1.

### Other measured facts
- **Horizontal overflow:** `/` at 390 px has `scrollWidth` 405. The culprit is `.public-menu-button` (right edge at 405 px), pushed out by prefs + language toggle + CTA. Every other route fits at 390.
- **Keyboard:** Tab order on `/` is logo → 6 nav links → prefs → language → CTA → hero CTAs. The focus ring is visible (`globals.css:716`) but is `#39FF14`, which is 1.36:1 on white and fails the 3:1 non-text minimum (`home_keyboard-focus_en_1440.png`).
- **Mobile menu:** `closesOnEscape: false` on every page.
- **Canonical:** `/about`, `/projects/x` and even the 404 all emit `<link rel="canonical" href="https://scar-group.com"/>`, which comes from `layout.tsx:26`.
- **Soft 404:** `/projects/anything` returns HTTP 200.

---

## 4. Page-by-page audit

Score: visual quality 1–5 against the brief's bar, where 5 is apple/linear level.

### 4.1 Home: overall **2/5** (EN desktop 3, mobile 2, AR 1)
Screenshots: `home_en_1440.png`, `home_en_390.png`, `home_ar_1440.png`, `home_ar_390.png`, `home_menu-open_en_390.png`, `home_menu-open_ar_390.png`, `home_mocked-data_en_1440.png`, `home-contact_form-*_en_1440.png`

| Section | Contains / works | Broken | Score | Redesign proposal |
|---|---|---|---|---|
| **Header** | Logo, 6 links, prefs ⚙, عربي toggle, green CTA "Start a project". Sticky, blurred white. | 390: overflows by 15 px; CTA wraps to 2 lines; menu button clipped (`home_en_390`). Opening the menu scrolls the page sideways (`home_menu-open_en_390`: logo cut off on the left). No active-link state, no `aria-current`. The CTA label differs per page ("Start a project" vs "Let's Talk"). The ⚙ is a dashboard control. | 2 | Transparent over the hero, turning solid on scroll. Logo, centered nav, a language switch styled as text ("EN / ع"), one CTA. Mobile: logo + language + menu button only; CTA moves into the menu. Active link marked by a small green triangle under it. |
| **Hero** | Dark gradient, 4-line headline with "moves" in neon green, intro, 2 CTAs; right: `concrete-building.png` as a CSS background (`globals.css:303`) in a rounded card. | Image beside the text, not full-bleed (the brief requires full-bleed). The image's left third is solid black and reads as a dead slab. The one-word green accent is a template tell. The CSS background is unoptimised and is the LCP. "Explore our work" → `/divisions` (label/target mismatch). The `→` is not mirrored in AR. | 3 | Full-bleed 100svh image with a slow scale-in, and the headline set large over the dark negative space, bottom-start aligned. One primary CTA plus a quiet text link. `next/image` with `preload` and proper `sizes`. Detailed concept in §8 and §9. |
| **Trust strip** | 5 uppercase words (Software … Cloud). | Not a trust strip: it repeats the services. 8–9 px in AR. Spread edge to edge, it reads as filler. | 1 | Replace with real proof: client logos (if approved), or 3 factual statements (markets served, disciplines, year founded). Otherwise fold into the hero foot as a quiet capability line. Needs director input (§10). |
| **About** | Eyebrow, H2, "8 Connected disciplines" stat, paragraph, wide atrium image. | Inline styles (`public-home.tsx:135`). The H2 line-height is too loose (big gap between lines in `home_en_1440`). The lone "8" stat is weak. | 3 | Split editorial layout: a short manifesto paragraph at display size; the atrium image as a tall portrait crop beside it. Drop the stat, or make it part of a 3-fact row. |
| **Services ×8** | 4×2 white cards, numbers 01–08, title, one line. | Generic SaaS card grid (the brief says avoid). Numbering implies a sequence that doesn't exist. Card borders collide, leaving diamond artifacts at the corners. Text is 9–12 px. | 2 | Present as a typographic index: one large list with hover or tap to reveal one line + a link. Or 2 rows of 4 without boxes, separated by space and hairlines. Use a green triangle marker on the active item instead of numbers. |
| **Departments ×8** | Dark section, 2-column rows "SCAR Digital … Labs" with ↗. | Same 8 items as Services, in the same order. The ↗ is a decorative `<span>`, not a link: false affordance. English only in AR. | 2 | Keep the section (frozen IA) but give it a different job: **who**, not **what**. Each division is a full-width row that opens to its lead, capabilities and a link to `/divisions#slug`. Or merge with Services, which needs approval (§10). |
| **Selected work** | H2 + copy; case-study cards when the API returns data (show an "EN" language badge); server-room image; dark button "Start a project" → `/projects`. | With no data it is a stock image plus a mislabeled button glued to the image's bottom edge. The "EN" badge is noise. Mocked cards (`home_mocked-data_en_1440`) misalign and leave an empty third column. | 2 | With data: 1 featured case (full-width image, title, outcome) + 2 secondary. With no data: an intentional "Work in progress" panel explaining the approval policy, with a CTA "Discuss your project". Never a bare stock photo. |
| **Team ×10** | Dark 5×2 grid: role, name, "SCAR GROUP". | No photos. "SCAR GROUP" repeated 10×. 3 people listed by first name only. Roles English-only in AR. 8–9 px role labels. | 2 | Portrait grid (uniform B/W treatment, green hairline on hover), or with no photos a typographic roster grouped by division. Needs photos/consent (§10). |
| **Contact** | Heading, copy, careers line, 6-field form, honeypot, note, status message. | The heading crashes into the paragraph (no spacing, `home_en_1440__3`). The careers line contradicts its link. The note is English in AR. Status appears below the button, separated from the form. No field-level errors. Validation messages come from the browser, in the browser's language. | 3 | Two-column: a large invitation on the start side, a quiet form on the end side. Inline validation in the active language. Success replaces the form with a confirmation panel. One shared form component with `/contact`. |
| **Footer** | Logo, tagline, 3 link columns, "Back to top". | English only, even on AR pages. In RTL the punctuation flips (".TECHNOLOGY. CREATIVITY. INTELLIGENCE"). No contact details, no social links, no privacy policy (forms collect personal data). | 3 | Big closing statement + CTA; columns: Company / Work / Contact (email, phone, city); language switch; legal line. Fully localized. |

**RTL notes (Home AR):** the layout mirrors via `dir` on `<main>`, but `<html>` stays `lang="en" dir="ltr"`. All eyebrows ("OUR SERVICES", "THE TEAM" …), department names and descriptions, team roles, the form note and the footer stay English. Arrows `→` and `↗` are not mirrored. The h1 renders in **Arial** ("Sora 4 glyphs, Arial 21 glyphs"). Labels at 8–9 px with letter-spacing are close to unreadable in Arabic (`home_ar_1440__0`).

### 4.2 About: **3/5**
Screenshots: `about_en_1440.png`, `about_en_390.png`, `about_menu-open_en_390.png`
- **Intro** ("01 / SCAR GROUP", eyebrow, H1, lede): clean and confident type. Page numbering "01–05" across pages is meaningless, and two stacked labels above the H1 is a template tell. Large H1 works.
- **Image + "How we work"**: good atrium image. The copy panel sits a few px lower than the image (white gap at the top right, `about_en_1440__0`). The copy duplicates Home's About text word for word.
- **Statement band** ("Technology. Creativity. Intelligence."): strong, but it is the tagline already shown in the hero eyebrow and footer, so it repeats 3× per visit.
- **Approach** (Understand / Shape / Deliver): genuinely sequential, so numbering is justified here. Well spaced. 12 px body is small.
- **People**: one sentence, no people. Feels unfinished.
- No language toggle. English only.
- **Proposal:** make About the story page. Origin, Egypt + international, how the divisions connect (a diagram built from the triangle motif), the 3-step approach as a horizontal timeline, leadership (from the Team data), and a closing CTA.

### 4.3 Divisions: **2.5/5**
Screenshots: `divisions_en_1440.png`, `divisions_en_390.png`
- **Intro**: same pattern as About.
- **8 rows**: large names, but each row has one line of text. The only link is an 8 px ↗ in the far corner: the tap target is far below 24 px and the whole row isn't clickable. All 8 link to `/contact` without pre-selecting the service.
- **CTA band**: good dark band with a white button.
- **Proposal:** each division gets an anchored block (`#digital` …): name, 2–3 line positioning, 4–6 capabilities, the lead person, and a CTA that opens Contact with that service pre-selected (`?service=`, client-side only; the payload field stays `service`). A sticky side index on desktop with a green triangle on the active division.

### 4.4 Projects: **2/5**
Screenshots: `projects_en_1440.png`, `projects_en_390.png`, `projects_mocked-data_en_1440.png`
- With the API down: the "Project stories will appear here" empty state, same as "no stories". No loading state; the area is blank until the fetch resolves. H2 line-height is too loose.
- With data (mocked): clean numbered rows with tiny ↗. Acceptable, but there are no images.
- The full-bleed server-room image at the end has no purpose.
- Always fetches `language=en`.
- **Proposal:** grid of case cards with a cover image, sector, division and an outcome line. Filter by division. Distinct states: loading skeleton, empty (approval policy + CTA), error ("Projects couldn't load. Refresh the page or contact us.").

### 4.5 Case study `/projects/[slug]`: **1/5**
Screenshots: `case-study_en_1440.png`, `case-study_en_390.png`, `case-study_mocked-data_en_1440.png`
- Not-found state: **no horizontal padding** (text flush to the viewport edge), the footer stops mid-viewport with white space below, HTTP 200, title "Project — SCAR GROUP".
- Found state (mocked): the body is a single `<p>` (paragraphs collapse), a narrow column, and the same building image as the hero. "Back to projects ↗" arrow points the wrong way.
- Fetches the full list client-side for one item. No per-slug metadata.
- **Proposal:** server-side fetch (same endpoint and contract) in the page, `generateMetadata` from the case, `notFound()` for unknown slugs (real 404). Layout: hero image, facts sidebar (client / division / year), body with proper paragraphs, next-project link.

### 4.6 Insights: **2/5**
Screenshots: `insights_en_1440.png`, `insights_en_390.png`
- Intro + half-image/half-text "No published articles yet". The coast image is the most beautiful asset on the site, used here for an empty state.
- No data source exists; this is a static placeholder.
- **Proposal:** a deliberate "coming soon" for now. One short paragraph on what will be published, and a CTA to talk to the team. Whether it stays in the main nav is a question for the director (§10).

### 4.7 Contact: **3/5**
Screenshots: `contact_en_1440.png`, `contact_en_390.png`, `contact_form-{loading,error,success}_en_1440.png`
- Works. The form card is tidy. Error and success messages appear above the button (`role="status"`).
- Differences from the Home form: placeholder "Select a division" vs "Select a service", "Thank you." vs "Thanks.", honeypot via `.honeypot` class vs inline style, note position.
- No language toggle. Payload hardcodes `language: "en"`.
- No alternative contact methods (email, phone, WhatsApp, address).
- **Proposal:** one shared `LeadForm` used here and on Home. Large intro on the start side; on the end side the form with inline validation; below, direct channels and response-time expectation. After success, replace the form with a confirmation that says what happens next.

### 4.8 Careers: **2/5**
Screenshots: `careers_en_1440.png`, `careers_ar_1440.png`, `careers_en_390.png`, `careers_ar_390.png`, `careers_menu-open_{en,ar}_390.png`, `careers_form-*_en_1440.png`
- Works, and has the only working AR toggle besides Home. The form card fills only half the width on desktop, leaving the right half empty.
- Eyebrow "TECHNOLOGY. CREATIVITY. INTELLIGENCE." stays English in AR, with bidi-broken punctuation. Header labels are duplicated inline (`career-application-form.tsx:48`). Footer is English.
- Built on client-portal classes (`portal-welcome`, `portal-card`, `portal-form`), so any portal restyle changes Careers.
- Loading state: the button greys out with "Sending…" (`careers_form-loading_en_1440.png`). Good, but fields stay editable.
- **Proposal:** a two-part page. "Why SCAR" (culture, disciplines, how hiring works) and the form side by side. Use its own public form styles.

### 4.9 404: **1/5**
Screenshots: `404_en_1440.png`, `404_en_390.png`
- **Logo invisible:** `not-found.tsx:8` renders `<ScarLogo />` without `inverse`, and the logo paths use hardcoded `fill="#080B0D"` (`scar-logo.tsx:14,18`), so `.not-found-page .scar-logo { color:#fff }` (`globals.css:118`) has no effect. Only the green triangle shows.
- **"Return home" invisible:** `button-dark` on a `#080b0d` page.
- No header or footer, English only, `<title>` falls back to the default.
- **Proposal:** use the public shell (header + footer). A large "404" set in outline type with the green triangle as a "you are here" marker. Localized copy, and links to Home, Divisions and Contact.

### Mobile menu (all pages): **1.5/5**
Screenshots: `*_menu-open_en_390.png`, `home_menu-open_ar_390.png`
- Drop-down under the header with a rounded bottom corner, page visible underneath. No Escape, no focus management, no `aria-controls`, no body-scroll lock. No CTA or language switch inside. Toggle icons are text glyphs (☰ ×).
- **Proposal:** a full-screen sheet (`<dialog>` or `role="dialog"` with `aria-modal`). Large stacked links with a staggered reveal (reduced-motion aware), language switch and CTA at the bottom, Esc and outside-tap to close, focus returned to the toggle.

---

## 5. Language audit

### 5.1 `<html lang/dir>` behaviour
- `app/layout.tsx:51`: hardcoded `lang="en" dir="ltr"`.
- `app/layout.tsx:55`: inline script reads the **dashboard** preference `localStorage["scar-os-preferences"].language` and sets `<html lang/dir>`. A staff member who picked Arabic in the OS will see the English public site with `dir="rtl"` on `<html>`.
- `PublicHeader` renders `PreferencesButton` (`public-site.tsx:67`). On mount, its effect calls `applyPreferences` (`preferences-panel.tsx:21–27`), which writes `html.lang/dir` from the same OS preference. The public header is therefore one more place that writes `<html lang/dir>`.
- Home/Careers toggles set `lang/dir` only on their own `<main>` (`public-home.tsx:118`, `career-application-form.tsx:47`). Measured: after toggling AR, `html` = `en/ltr`, `main` = `ar/rtl`.

### 5.2 Where language resets or is hardcoded
| Location | Issue |
|---|---|
| `public-home.tsx:81` | `useState<Language>("en")`: resets on every mount |
| `career-application-form.tsx:20` | `useState("en")`: same |
| `public-site.tsx:68` | Toggle only renders if `onToggleLanguage` is passed. None of the inner pages pass it |
| `public-site.tsx:149`, `:174` | `case-studies?language=en` hardcoded |
| `public-site.tsx:204` | Lead payload `language: "en"` hardcoded |
| `public-home.tsx:119`, `career-application-form.tsx:48` | Nav labels passed as positional string arrays and duplicated in two files |
| Persistence test (`report.json → checks.languagePersistence`) | Toggle AR on `/`, click "About": About is EN. Back to `/`: EN again |

### 5.3 English-only user-visible strings (file:line)
- **`public-site.tsx`**: nav labels `:19–24`; division names and descriptions `:28–35`; `aria-label` "SCAR GROUP home" `:53`, `:80`; "Open/Close navigation" `:57`; "Change language" `:68`; "Let's Talk" `:69`; **entire footer** `:81–93`; "/ SCAR GROUP" `:102`; **entire About page** `:114–124` (incl. image alt `:116`); **entire Divisions page** `:134–138` (incl. "Discuss {name}" aria `:136`); **Projects page** `:159–164`; **Case study** `:180` (Loading / Not found / Back); **Insights** `:187–188`; **Contact page** `:207–229` (all labels, placeholder, messages, note, button, "Leave this blank").
- **`public-home.tsx`**: team roles `:23–32`; departments `:12–19` (shown in AR); eyebrows "SCAR GROUP" `:135`, "OUR SERVICES" `:142`, "OUR DEPARTMENTS" `:147`, "SELECTED WORK" `:152`, "THE TEAM" `:159`, "LET'S TALK" `:165`; image alts `:138`, `:154`; "SCAR GROUP" under each team member `:160`; service `<option>` names `:172`; honeypot label `:174`; form note `:177`; `access: "Team access"` defined but unused `:39`, `:64`.
- **`career-application-form.tsx`**: eyebrow `:49`; honeypot label `:57`; header CTA/labels inline `:48`.
- **`scar-logo.tsx`**: `aria-label="SCAR Group logo"` `:17`; tagline `:26`.
- **`not-found.tsx`**: `:7`, `:11–16`.
- **`preferences-panel.tsx`** (rendered in the public header, out of scope to edit): "Display preferences", "Density", "Motion", "Contrast" and the option labels.
- **Metadata**: `layout.tsx:5–47` (title, description, OG, Twitter, `locale: "en_US"`), each `page.tsx` metadata, `manifest.ts`. No Arabic metadata and no `hreflang` anywhere. `sitemap.ts` has no alternates.
- **Browser-native validation bubbles** (`required`, `type="email"`) follow the browser's UI language, not the page's.

### 5.4 Arabic rendering
- Font stack `"Sora Variable", "Avenir Next", Arial, sans-serif` (`globals.css:18`). `@fontsource-variable/sora` ships only `latin` and `latin-ext` files. Measured through CDP `getPlatformFontsForNode`: the AR h1 renders as **Sora (4 glyphs: punctuation and spaces) + Arial (21 glyphs)**. On Android or iOS it will be a different system font, so the result is inconsistent.
- 38 rules apply negative letter-spacing or uppercase. The h1 uses `letter-spacing: -.08em` (`globals.css:~1000`). These need a `:lang(ar)` reset: no tracking, no uppercase, and a taller line-height (Arabic needs about 1.3–1.5 for display vs 0.95–1.05 for Latin).
- Mixed bidi: Latin names inside Arabic ("SCAR GROUP", "DevOps") are fine. English text inside an RTL container breaks punctuation placement (footer, careers eyebrow).

---

## 6. CSS audit

Method: parsed `src/app/globals.css` with PostCSS. Each rule's classes were matched against the class names used in public files (`public-home`, `public-site`, `career-application-form`, `scar-logo`, `not-found`) and in all other `.tsx` files. The script is in the session scratchpad and can be re-run on request.

| Bucket | Rules |
|---|---|
| Element / global (`*`, `html`, `body`, `a`, `button…`, focus, reduced-motion, `html[data-*]`) | 22 |
| Public-only | 369 |
| Dashboard-only | 560 |
| **Shared** (selector touches classes used on both sides) | **165** |
| Dead (class used in no `.tsx`) | 18 |
| **Total** | 1,134 |

### Structure (layers of overrides, all appended)
1. `:3–255`: original base (tokens `:root` #1, public, OS, portal, both mixed)
2. `:257–433`: "SCAR editorial identity" (`:root` #2 redefines `--paper` from `#f5f5f5` to `#ffffff`, adds `--blue: #39ff14`), mostly public
3. `:434–711`: "same identity continues through the OS…", mixed
4. `:712–959`: "Unified SCAR OS control language" (`:root` #3 at `:800`), global focus ring, preferences, `html[data-*]`
5. `:960–2641`: "2026 interface refresh" (`:root` #4 at `:961`). Mostly dashboard, but public overrides are scattered at about `:990–1030`, `:1200–1310` (footer), `:1500–1600`, `:2150–2240`, `:2380–2400`, `:2500+`

### Duplication
Redefinition counts: `.button-primary` 11×, `.hero-art` 11×, `.button-dark` 10×, `.hero` 8×, `.service-card` 8×, `.service-grid` 8×, `.site-header` 7×, `.team-card` 7×, `.team-grid` 7×, `.nav-links` 6×, `.hero h1` 6×. There are 4 `:root` blocks, and the brand token `--paper` changes value between them, so the brief's `#F5F5F5` is not what renders (white is).

### Dead rules
`.brand-mark` `:25`; `.footer` / `.footer strong` `:111–112`, `:245`, `:364`; `.public-footer-top*` `:367–369`, `:660` (the component uses `.public-footer-main`); `.team-badge*` `:587–593`, `:1771`, `:1779`. Also `.orbit*` `:58–63`: the hero orbit markup still renders (`public-home.tsx:128`) but is hidden by `.orbit { display:none }` `:305`, so it is dead markup plus dead CSS.

### Shared-risk selectors (do not edit; public must stop depending on them)
`.field`, `.field label/input/select/textarea` (+ focus/hover/placeholder), `.button-primary`, `.button-dark`, `.button-quiet`, `.eyebrow`, `.brand`, `.scar-logo*`, `.page-title`, `.form-note/.form-error/.form-success`, `.mobile-menu-button`, `.portal-welcome`, `.portal-card`, `.portal-form`, `.career-consent`, `.career-content`, `.preferences-*`, the global `:focus-visible` (`:715–718`), `html[data-motion|density|contrast]` (`:830–843`), and `body` font/background (`:18`, `:274`).

### Dashboard issues noticed (out of scope, reported only)
- The `/os/login` logo triangle is magenta. `.login-card .scar-logo.inverse .scar-logo-mark { filter: invert(1) }` (`:439`) inverts `#39FF14`. See `os-login_1440.png`.
- `html[dir="rtl"] .sidebar-nav a { flex-direction: row-reverse }` (`:844–845`) double-reverses, because flex already follows `dir`.

### Tailwind
`@import "tailwindcss"` (`:1`) is loaded, but no Tailwind utility class is used anywhere. Only its Preflight reset is active, and the dashboard relies on it. Keep it.

### What isolation takes
Next 16's own docs (`node_modules/next/dist/docs/01-app/01-getting-started/11-css.md:294`) say global stylesheets imported in components are **not removed on navigation**. Any public CSS therefore stays loaded when a user goes to `/os/login`, so isolation must be by selector, not by file. The plan:
1. Wrap every public page (and the 404) in one `PublicShell` element with `class="public-site"` plus `lang`/`dir`.
2. New styles in `src/styles/public/` (`tokens.css`, `base.css`, `shell.css`, `home.css`, `pages.css`, `forms.css`), every rule nested under `.public-site` (native CSS nesting, handled by the existing Tailwind v4 / Lightning CSS pipeline). Tokens are declared on `.public-site`, not `:root`.
3. New public markup uses **new class names** (e.g. `ps-hero`, `ps-btn`, `ps-field`) so none of the 165 shared or 369 old public rules match it. No specificity fights and no edits to shared selectors.
4. The old public-only rules become dead once each phase lands. Delete them in Phase 5 in one reviewed removal, with before/after `/os/login`, `/os` and `/portal` screenshot diffs.
5. Global element rules that public needs to override (body background, focus ring, scroll behaviour) are overridden inside `.public-site` only.
6. Regression check after every CSS change: `node scripts/capture.mjs <phase>` and compare `os-login_*.png` with `00-before/os-login_*.png`.

---

## 7. Content, links, forms, empty states

### Duplicated data
- The disciplines list exists 3×: `public-home.tsx:11` (`departments`), `public-site.tsx:27` (`divisions`) and `copy.*.serviceTitles/serviceCopy` (`public-home.tsx:50–51`, `70–71`). Same 8 items, different wording ("Software, web, mobile…" vs "Web, mobile, commerce…"). Only the Services copy has Arabic.
- Nav labels exist 3× (`public-site.tsx:18`, `public-home.tsx:37/63`, `career-application-form.tsx:48`).
- The tagline "Technology. Creativity. Intelligence." is hardcoded in 6 places.
- There are **two contact forms**, Home (`public-home.tsx:166–179`) and `/contact` (`public-site.tsx:219–230`). They have different ids, placeholders, success copy, honeypot technique and layout, but the same endpoint and payload. Make it one component.

### Broken or misleading links and CTAs
| Where | Label | Goes to | Problem |
|---|---|---|---|
| `public-home.tsx:126` | "Explore our work" / "اكتشف خدماتنا" | `/divisions` | EN says work, AR says services, and the target is divisions |
| `public-home.tsx:155` | "Start a project" | `/projects` | Should go to `/contact`; `/projects` is a portfolio |
| `public-home.tsx:165` | "Careers: … Send a note through the project form ↗" | `/careers` | The text contradicts the target; a careers form exists |
| `public-home.tsx:148` | ↗ on each department | (none) | Decorative arrow on a non-link |
| `public-site.tsx:136` | 8 px ↗ per division | `/contact` | Tiny target; service not pre-selected |
| `public-site.tsx:180`, `:117`, `:162` … | "Back to projects ↗" etc. | — | ↗ means "external/forward". A back link needs a back arrow, mirrored in RTL |
| `public-site.tsx:86` | "Team access" | `/os/login` | Login exposed in the public footer. Fine if intended (§10) |
| Header CTA | "Start a project" (home) / "Let's Talk" (inner) | `/contact` | Inconsistent naming |

### Placeholder content
- Team: no photos. 3 first-name-only entries (Amir, Samuel, Manar). "SCAR GROUP" repeated under every name. Names are English only. These are real employees' names, so consent is needed (§10).
- About "People" section: one sentence, no people.
- Insights: static "No published articles yet". There is no CMS or API.
- The hero orbit markup is still rendered but hidden (`public-home.tsx:128`).

### Empty and error states (API not running)
| Surface | Loading | Empty | Error |
|---|---|---|---|
| Home "Selected work" | nothing | section shows only a stock image + button | silently same as empty |
| `/projects` | blank area until fetch ends | "Project stories will appear here." | **same as empty**: misleading |
| `/projects/[slug]` | "LOADING / Loading project." (unpadded) | "NOT FOUND" (HTTP 200, unpadded) | same as not found |
| `/insights` | n/a | static | n/a |

### Forms (requests were intercepted by Playwright and nothing was sent)
Payloads match the contracts exactly. Leads: `name, company, email, phone, service, message, website, language`. Careers: `full_name, email, phone, role_interest, portfolio_url, message, website, consent (boolean), language`. See `report.json → checks`.

| Form | Loading | Error | Success | Gaps |
|---|---|---|---|---|
| Home lead | button "Sending…", disabled | red text below the button | green text below the button, form reset | Message sits apart from the form. Note is EN in AR. No inline field errors |
| `/contact` lead | same | red, above the button (`contact_form-error_en_1440.png`) | green "Thank you…" | `language: "en"` always. No AR |
| Careers | button greys out (`careers_form-loading_en_1440.png`) | red | green, form reset | Fields stay editable while sending. The consent checkbox uses the browser default green |

All forms: no `autocomplete` hints (`name`, `email`, `tel`, `organization`), and no `aria-describedby` linking errors to fields. The success state doesn't move focus. Validation relies on native bubbles. The privacy note promises limited use, but there is no privacy policy page or link.

---

## 8. Images and art direction

| File | Size | What it shows | Used on | Verdict |
|---|---|---|---|---|
| `concrete-building.png` | 1264×848, 473 KB, RGBA | Brutalist concrete volume over a black reflecting pool. The left third is solid black | Home hero (CSS bg), case study | **Keep as a mood reference.** The black left mass is ideal negative space for a headline, but the resolution is too low for full-bleed (needs ≥2880 px wide for 1440@2x) |
| `concrete-atrium.png` | 1264×848, 795 KB, RGBA | Sculptural concrete stair atrium, top light | Home About, About feature | **Keep** for About at ≤ 60 vw. The strongest "engineered" image |
| `server-room.png` | 1264×848, 643 KB, RGBA | Symmetric server corridor, cold light | Home work, Projects footer | **Keep for Cloud/Cyber division only.** It is the most stock-looking of the four; don't use it as generic "work" filler |
| `coast-texture.png` | 1264×848, 1.1 MB, RGBA | Aerial black rock meeting white surf | Insights | **Keep**, the most distinctive. Good for Insights, 404 or section dividers. Slight banding in the dark sea |

All four are RGBA PNGs with no transparency, low resolution, and look AI-generated (server-room rack labels). `next/image` converts them for delivery, but the source sets the quality ceiling.

### Art direction for the redesign
- **One world:** monochrome architecture and infrastructure. Deep blacks, soft concrete greys, overcast light, no people faces in heroes. Grade everything the same way: neutral B/W, lifted blacks to about `#0B0E10` to match `--ink`, fine grain.
- **The green is light, not paint.** Where an image carries green, it is a single practical light source: a thin LED seam, a status light, a laser line. Ideally it forms or suggests the logo triangle. Never a colour wash or gradient overlay.
- **Hero (new, required):** dusk, a monolithic concrete volume shot low and wide, with a narrow triangular opening glowing SCAR green at the focal point. Composed with a dark mass on the inline-start side for the headline. Deliver 3200×1800 desktop and 1200×1600 portrait mobile crops. For RTL, use a mirrored crop or an alternative composition, not a CSS flip, so the light still falls on the side away from the text. Optional: a 6–8 s silent loop (slow dolly-in, under 2.5 MB, poster = still) if the director approves video.
- **Section imagery:** one image per division in the same series. Digital: glass and steel lines. AI: abstract light field. Cyber: server corridor (existing). Creative: studio light on concrete. Marketing: city grid from above. Media: film light through slats. Cloud: atrium (existing). Labs: macro of circuitry or material. Plus a team photo series if available.
- **Where existing images stay:** atrium on About; server room on the Cyber/Cloud division; coast on Insights or 404; concrete-building as the interim hero until the new shoot exists (upscaled source needed, ≥2880 px).

---

## 9. Proposals

### 9.1 i18n architecture

| | (a) Context + persisted cookie/localStorage, same URLs | (b) Locale routes (EN at current URLs, AR at `/ar/...`) |
|---|---|---|
| SEO | Crawlers only see EN (no cookie). Arabic is not indexable. `hreflang` is impossible | Each language has its own URL, server-rendered, per-language `generateMetadata`, `hreflang` alternates and sitemap alternates |
| `<html lang/dir>` | Root layout must read `cookies()` (makes **every** route dynamic, dashboard included), or rely on the pre-paint inline script (SSR HTML still EN, with a flash of English content unless public pages read the cookie themselves) | Known from the URL. Set `lang/dir` on the `.public-site` wrapper server-side; the existing head script sets `<html>` from `location.pathname` before paint. Pages stay static |
| Persistence | Cookie: survives reloads and navigation | URL *is* the state, so it survives reloads, navigation, shared links and bookmarks. Optional cookie to remember the choice on `/` |
| Effort | Lower: dictionary + context provider + toggle | Moderate: dictionaries + `lang` prop on page components + 9 thin wrapper pages under `app/ar/**` + localized `href` helper |
| Risk to dashboard | Low to medium (cookie read in the root layout changes dashboard rendering mode) | **Low**, as long as the root layout is not moved. No proxy, no `[lang]` root segment, `app/os/**` untouched |

A "full" (b) with `app/[lang]/layout.tsx` as root layout plus `next/root-params` (documented in `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/next-root-params.md`) would need multiple root layouts. That means moving `app/os/**` and `app/portal/**` into route groups (`layout.md:142–146`), which touches dashboard files. **Not recommended.**

**Recommendation: (b), URL-based without moving the root layout.**
- EN stays at the current URLs (no redirects, no SEO loss). AR lives at `/ar`, `/ar/about`, … via thin `app/ar/**/page.tsx` wrappers that render the same server components with `lang="ar"`.
- One dictionary source: `src/i18n/dictionaries/{en,ar}.ts`, typed so a missing Arabic key fails the build.
- The language switch links to the counterpart URL of the current page.
- The `layout.tsx` head script is changed to (1) set `html lang/dir` from the path for public routes and (2) apply OS preferences only on `/os` and `/portal`.
- The API `language` param and payload field come from the page language (same endpoints and fields).

### 9.2 Two design directions

**Direction A: "Monolith & Signal"** (recommended)
- **Idea:** dark-first and cinematic. SCAR is presented as built structures (architecture and infrastructure) with a single green signal running through them, the way the triangle sits inside the logo.
- **Colour:** `--ink #080B0D` (base), `--ink-2 #111518` (raised), `--paper #F5F5F5` (light sections and text on dark), `--stone #8A9096` (secondary text on dark, ≥ 4.5:1), `--signal #39FF14` (dark backgrounds only), `--signal-deep #167A06` (green on light: 5.5:1 on white). Green budget: under 2% of any screen. Allowed uses: triangle markers, active and focus states, one hairline per section, the hero light.
- **Type:**
  - EN: **Sora** (already the brand face and self-hosted). Display weights 600–700 with tracking about −0.03em, not today's −0.08em which crushes the letterforms. Body 400 at 17/28.
  - AR: **Alexandria** (variable 100–900, Arabic + Latin, geometric construction that sits next to Sora without clashing). Display tracking 0, line-height 1.35. Scale: 15 / 17 / 21 / 28 / 40 / 56 / 88 / 128 (desktop display).
  - No tracked uppercase labels. Section context comes from a small triangle marker + sentence-case title.
- **Grid:** 12 columns, 1280 content width inside 1440, 24 px gutters (16 px mobile). Full-bleed image bands break the grid on purpose once per page. Generous vertical rhythm: 160 / 120 / 80 px section spacing at 1440 / 768 / 375.
- **Motion:**
  - One orchestrated hero moment: the image settles from 1.06 to 1.0 over 1.6 s; headline lines unmask upward, staggered 80 ms; the green triangle seam "lights" last.
  - After that, motion only answers actions: menu sheet, hover underline drawing in green, View Transitions cross-fade between pages.
  - `prefers-reduced-motion` turns all of it off.
- **Hero concept:** 100svh full-bleed concrete-at-dusk image. Headline bottom-start in 88–128 px Sora/Alexandria, e.g. "We build what moves business forward." / "نبني ما يدفع أعمالك للأمام." Beneath it: one green-outlined primary button "Start a project" and a text link "See our divisions". A thin green triangle marks the scroll cue.

**Direction B: "Blueprint"**
- **Idea:** light-first technical editorial. The site reads like a precise engineering drawing: off-white paper, a visible construction grid, measured spacing. Images sit in framed windows inside the grid; the hero image is still full-bleed, overlaid with fine grid lines.
- **Colour:** `--paper #F5F5F5` base, `--ink #080B0D` text, `--line #D5D8DB`, `--signal-deep #167A06` for links and markers on paper, `#39FF14` only on dark bands (footer, hero overlay).
- **Type:** **IBM Plex Sans** (variable width + weight) and **IBM Plex Sans Arabic** (designed as one superfamily with matched metrics, the most "engineered" pairing). Condensed width for display. Body 16/26.
- **Grid:** 12-column grid drawn as hairlines in hero and section headers. Content snaps to it.
- **Motion:** lines draw in (stroke-dashoffset) once when a section first enters; triangle markers plot onto the grid.
- **Hero concept:** a full-bleed image with a measured overlay grid. The headline is set inside one "cell". Coordinates are replaced by meaningful facts (disciplines, markets).
- **Risk:** hairline-heavy editorial layouts are a common generated look, and light-first is less cinematic than the brief asks for.

**Recommendation: A.** It matches the brief's words ("cinematic", "black & white", "full-bleed hero", "calm confidence"), keeps Sora for brand continuity with the dashboard, and suits the existing image set. Borrow B's precision in details: exact alignment, measured spacing, the triangle as a plotting marker.

### 9.3 Dependencies (proposals only, nothing installed)
1. **Arabic font: Alexandria.** Two ways:
   - **Preferred:** `next/font/google`, which is built into the existing `next` package, so `package.json` doesn't change. Next 16 lists `Alexandria` with subsets `arabic, latin, latin-ext` and a variable `wght` axis (`next/dist/compiled/@next/font/dist/google/font-data.json`). Files are downloaded at build time and self-hosted, with automatic fallback metrics, so there is no CLS. **Caveat:** the build needs network access to Google Fonts, including inside the Docker build. Please confirm that's acceptable.
   - **Alternative:** `@fontsource-variable/alexandria` as a dependency (works offline, needs your approval for `package.json`).
2. **Keep `@fontsource-variable/sora`** as is (the dashboard uses `"Sora Variable"`), so the dashboard is unaffected.
3. **No i18n library** (next-intl etc.). Two languages and typed dictionaries don't justify one.
4. **No animation library.** CSS + IntersectionObserver + View Transitions cover the motion plan.
5. **Lighthouse CLI** (dev-only, or run through `npx` without adding it) for Phase 5 scoring. Optional.

### 9.4 Phase plan

**Phase 1: Foundations**
- 1.1 Style isolation: `src/components/public/public-shell.tsx` (`.public-site` wrapper, `lang`/`dir`, skip link, landmarks); `src/styles/public/{tokens,base}.css`. Verify `/os/login` is unchanged.
- 1.2 Typography: Alexandria through `next/font` in `app/layout.tsx` (CSS variable only, applied under `.public-site:lang(ar)`); type scale and Arabic resets in `src/styles/public/base.css`.
- 1.3 i18n: `src/i18n/config.ts`, `src/i18n/dictionaries/{en,ar}.ts`, `src/i18n/href.ts`; `app/ar/**/page.tsx` wrappers; per-page `generateMetadata` with `alternates.languages`; `app/sitemap.ts` alternates; remove the root `alternates.canonical` and fix the head script in `app/layout.tsx`.
- 1.4 Single content source: `src/content/{divisions,team,navigation}.ts` (bilingual).
- 1.5 Server-first: public page components become Server Components. Client islands only for the menu, forms and language switch (`src/components/public/*`).

**Phase 2: Shell**
- `src/components/public/{site-header,mobile-menu,language-switch,site-footer}.tsx`, `src/styles/public/shell.css`.
- `app/not-found.tsx` rebuilt inside the shell (localized by path).
- Remove `PreferencesButton` from the public header, pending approval (`public-site.tsx:67`).

**Phase 3: Home**, one task per section, in order:
- hero, then trust strip, about, services, departments, selected work (incl. states), team, contact (shared `LeadForm`), footer polish
- Files: `src/components/public/home/*.tsx`, `src/styles/public/home.css`, `public/images/**`, `app/page.tsx`, `app/ar/page.tsx`. `public-home.tsx` retired at the end.

**Phase 4: Inner pages**
- About, Divisions (anchors + `?service=` preselect), Projects + case study (server fetch of the same endpoint, `notFound()`, `generateMetadata`), Insights, Contact (shared `LeadForm`), Careers (own form styles, not `portal-*`).
- Files: `src/components/public/pages/*.tsx`, `src/styles/public/pages.css`, `forms.css`, the matching `app/**/page.tsx` + `app/ar/**`. `public-site.tsx` and `career-application-form.tsx` retired.

**Phase 5: Polish**
- Motion pass (hero sequence, View Transitions, reduced-motion audit).
- Accessibility pass (contrast, focus, keyboard, screen reader on both languages).
- Performance: `next/image` `sizes`/`preload`, Lighthouse ≥ 90 ×4 on mobile.
- SEO: OG images per language.
- Remove the dead public rules from `globals.css`, with before/after dashboard screenshots.
- Full EN/AR QA at 375 / 768 / 1280 / 1440.
- Extend `tests/smoke.spec.ts` with public routes in both languages, and update the existing 404 test for the new copy.

---

## 10. Open questions for the director

1. **i18n:** approve recommendation (b): EN at current URLs, AR at `/ar/...`, no root-layout move. Should `/` auto-redirect returning Arabic visitors to `/ar` (needs a small `proxy.ts` limited to `/`), or should we never redirect and only offer the switch?
2. **`PreferencesButton` in the public header:** I recommend **removing** it. It is a dashboard density/contrast control, its language setting leaks into the public `<html lang/dir>`, and reduced motion is already honoured through `prefers-reduced-motion`. Approve?
3. **Arabic font:** Alexandria through `next/font/google` (needs network during `next build`, including Docker), or the `@fontsource-variable/alexandria` dependency?
4. **Services vs Departments:** the same 8 items appear twice on Home. Keep both with distinct jobs (services = *what you get*, departments = *who delivers*), or approve merging them into one section?
5. **Trust strip:** do we have client logos, or facts (founded year, markets, number of projects) we may publish? If not, may it become a quiet capability line inside the hero?
6. **Team:** do all 10 people consent to being named publicly? Are photos available? What are the full names and Arabic spellings for Amir, Samuel and Manar? Is "Zenab" the intended spelling?
7. **Imagery:** may we produce new hero and division images (generated or commissioned, ≥ 3200 px, graded to one look)? Is a short silent hero video loop acceptable?
8. **Contact details:** which public email, phone, WhatsApp, city/address and social links should appear in Contact and the footer? Is there a privacy policy page, or should one be created as a new public route (outside the frozen route list)?
9. **Insights:** keep it in the main nav while empty, or move it to the footer until articles exist?
10. **"Team access" → `/os/login`** in the public footer: keep, rename, or remove?
11. **Primary CTA wording:** one label everywhere. Is "Start a project" (recommended) OK?
12. **Case studies:** may the public pages fetch `GET /api/v1/public/case-studies?language=` **server-side** (same endpoint and contract, through `API_UPSTREAM`)? That enables real 404s and per-project metadata. It requires the API to be reachable from the Next server at request time.
13. **Dashboard bugs seen but not touched:** the magenta logo triangle on `/os/login` (`globals.css:439`) and the RTL double-reverse (`:844–845`). Log them for the dashboard team?
