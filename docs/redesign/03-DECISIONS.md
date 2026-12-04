# 03 — DECISIONS (director + owner), answers to the audit's §10

These are final for the night run. Where this file and the audit disagree, this file wins.

## Owner decisions (Mohamed)
1. **Team = the 10 people of SCAR Drone**, with their photos, names, roles (EN + AR) exactly as in `D:\Projects\scar-drone` (source of truth: that repo's content/messages and `public/images/team/*.webp`). Remove Amir, Samuel, Zenab Gamal, Amr Hussain Saleh from the public site.
2. **Contact channels = every channel that exists in the SCAR Drone site** (footer + contact page): WhatsApp, phone, email, location (Assiut, Egypt), and every social/profile link it has — even if some look like placeholders. Copy them exactly from the scar-drone source. Do not invent any.
3. **New pages approved** (both EN and `/ar`):
   - `/privacy` — privacy policy.
   - `/team/[slug]` — one profile page per team member (10), modeled on scar-drone's `/team/[slug]` (focus areas, background, role at SCAR, toolkit, highlights, links), content taken from scar-drone.

## Director decisions (answers to audit §10)
1. **i18n: option (b) approved.** EN at current URLs, AR at `/ar/...`, no root-layout move, no `[lang]` root segment, `app/os/**` untouched. **No auto-redirect** and no proxy; the language switch links to the counterpart URL. Typed dictionaries so a missing AR key fails the build.
2. **Remove `PreferencesButton` from the public header.** Do not edit `preferences-panel.tsx`. Fix the head script in `layout.tsx` so OS preferences apply only on `/os` and `/portal`, and public `lang/dir` comes from the path.
3. **Fonts via `next/font/google`** (no package.json change): **Alexandria** (Arabic display + body), **Geist Mono** (indices like `01 / 08`, micro-labels, coordinates, metadata). Keep **Sora** (self-hosted, already installed) for English. Same family as the SCAR Drone site → the two sites read as one brand.
   - Micro-labels in Geist Mono uppercase are allowed in **English only**, ≥ 11 px, contrast ≥ 4.5:1. In Arabic: no uppercase, no tracking, Alexandria.
4. **Services and Departments stay two sections** with distinct jobs: Services = *what you get* (outcomes/capabilities), Departments = *who delivers it* (the 8 SCAR divisions as units, each linking to `/divisions#slug`). One shared content source `src/content/divisions.ts`, no duplicated wording.
5. **Trust strip = real facts only**: winner at TechHackathon, Assiut University (Oct 2026) · 8 connected disciplines · 10 specialists · Assiut, Egypt — serving Egypt and international markets. Take exact wording/facts from scar-drone. **Never invent clients, logos, metrics, testimonials or years.**
6. **Imagery:** no new image generation is available tonight.
   - Use the existing 4 images + every real asset in scar-drone: team portraits, `images/journey/hackathon/*`, `images/journey/faculty/*`, `images/drone/*`, `images/use-cases/*`, `images/hero/*`, `video/hero-loop.webm`. Copy what you use into `apps/web/public/images/...` (keep names clear). Prefer `.webp`.
   - Home hero (group level, not drone): full-bleed `concrete-building.png` with a strong dark grade + subtle grain overlay (to hide its low resolution) + an animated SVG green **signal** (the logo triangle drawing itself / a thin light seam). Build the hero so a future high-res image or video can replace the source in one place.
   - Drone video/photos are used for the SCAR Drone feature and case study, not as the group hero.
7. **SCAR Drone = first case study and the Home "Selected work" feature.**
   - Static case study at `/projects/scar-drone` (+ `/ar/projects/scar-drone`) from `src/content/case-studies.ts`, written from scar-drone content (problem, solution, 4 agents, mission, zero-exploit, status, hackathon win, team). Cinematic: drone imagery/video, facts sidebar (division: SCAR Cyber + SCAR AI + SCAR Labs, year 2026, status: late prototype / early MVP).
   - Home Selected work: SCAR Drone as a full-width featured case (looping muted video or image, title "SCAR Drone — See the invisible airspace.", one-line outcome, two CTAs: "Read the case study" → `/projects/scar-drone`, "Visit SCAR Drone ↗" → https://scar-drone.vercel.app/en (or `/ar` in Arabic), `target="_blank" rel="noopener"`).
   - API case studies (if any) are listed after the static one; a static slug wins on collision.
8. **Contact details:** see owner decision 2. Show them on `/contact`, in the footer, and as a compact block on the Home contact section.
9. **Insights stays in the main nav**, redesigned as a deliberate, beautiful "coming soon" (what we'll publish + CTA). No fake articles.
10. **"Team access" stays in the footer only**, renamed "Team login" / "دخول الفريق", visually quiet.
11. **Primary CTA everywhere:** "Start a project" / "ابدأ مشروعك" → `/contact` (`/ar/contact`).
12. **Server-side case-study fetch approved**, same endpoint/contract via `API_UPSTREAM`, with a ≤ 2.5 s timeout and graceful fallback (static cases still render; no crash, no long hang when the API is down — it is down locally). Real `notFound()` for unknown slugs; `generateMetadata` per case.
13. **Dashboard bugs:** log both in `docs/redesign/DASHBOARD-BUGS.md`. Do not fix.

## Extra direction from the director
- **Design direction A "Monolith & Signal" is approved**, with these refinements borrowed from SCAR Drone's design language: page section indices in Geist Mono (`01 / 08`), a slim vertical section rail on long pages (desktop only), the green triangle as the "you are here" marker, and green used as *light*, never as a fill or gradient.
- Dark is the default surface; use 1–2 light sections per page for rhythm.
- Copy: rewrite for clarity and confidence, shorter is better. Arabic is written natively (Modern Standard Arabic, natural, not word-for-word). Keep brand names in Latin (SCAR, SCAR Drone).
