# 00 — Redesign Brief (always applies)

## Goal
Turn the SCAR GROUP public website into a premium, world-class company site — the level of polish of apple.com, samsung.com, linear.app, vercel.com, stripe.com — that expresses the SCAR identity: black & white, engineered, confident, with precise touches of SCAR green. Fully bilingual (English / Arabic) with real RTL. Everything that is broken must work.

## Scope — HARD RULES

### In scope (public site only)
- Routes: `/`, `/about`, `/divisions`, `/projects`, `/projects/[slug]`, `/insights`, `/contact`, `/careers`, 404.
- Files: `apps/web/src/components/public-home.tsx`, `public-site.tsx`, `career-application-form.tsx`, `scar-logo.tsx`; the matching `apps/web/src/app/**/page.tsx`; `app/not-found.tsx`; `app/layout.tsx` (fonts, `lang`/`dir`, metadata only); `apps/web/public/images/**`; public-site CSS; new files you create for the public site (components, data, i18n, styles).

### Out of scope — DO NOT MODIFY
- Backend: `apps/api/**`, `infra/**`, `docker-compose.yml`, Dockerfiles.
- Dashboard / OS / client portal: `app/os/**`, `app/portal/**`, and every component that is not listed above (`admin-panel`, `dashboard`, `os-shell`, `module-view`, `client-portal`, `login-form`, `preferences-panel`, all `*-panel.tsx`, …).
- API contracts: keep endpoints, methods and payload field names exactly as they are: `GET /api/v1/public/case-studies?language=`, `POST /api/v1/public/leads`, `POST /api/v1/public/careers`, including the `website` honeypot and `consent` boolean.
- `next.config.ts`, `package.json`, `package-lock.json`: do not change. If a dependency is needed (e.g. an Arabic font package), propose it in your report and wait for approval.

### Shared-risk areas
- `apps/web/src/app/globals.css` (≈2,600 lines) is shared with the dashboard. Do not alter selectors or tokens the dashboard uses. Target architecture: public-site styles live in their own scope (e.g. `src/styles/public/*.css` under a `.public-site` root class) so nothing can leak into the OS. After any CSS change, `/os/login` must look identical to before.
- `PublicHeader` renders `PreferencesButton` (dashboard component). Do not edit that component; decide in the audit whether the public header should keep it.

## Frozen information architecture
Pages stay. Sections inside pages stay — they may be completely redesigned, rewritten and re-ordered for storytelling only with approval, but never dropped or merged without approval.
Home sections today: Hero → trust strip → About → Services (8) → Departments (8) → Selected work → Team → Contact → Footer.

## Brand
- Base: near-black and off-white (current tokens in `globals.css` / `scar-logo.tsx`: `#080B0D`, `#F5F5F5`).
- Accent: SCAR green `#39FF14` from the logo mark — used sparingly: highlights, active/focus states, thin lines, glows, data points, the logo triangle as a motif. Neon green on white fails contrast: never use it for text on light backgrounds; define a deeper green for that case if needed.
- The green triangle in the logo is a reusable motif (section markers, loaders, cursor/hover details, dividers).
- Feel: premium, cinematic, engineered, calm confidence. Big typography, generous whitespace, strong grid, restraint, purposeful motion.
- Avoid: generic SaaS template look, icon-card grids, purple/rainbow gradients, clutter, decorative motion with no meaning.

## Quality bar
- **Hero**: full-bleed cinematic visual with the headline over it (not image-beside-text). Must be stunning on desktop and mobile.
- **Motion**: subtle, performant (CSS, IntersectionObserver, View Transitions where suitable). Honor `prefers-reduced-motion`.
- **Responsive**: 375, 768, 1280, 1440+.
- **Bilingual**: every public string available in EN and AR, on every public page, header, footer, forms, errors, 404 and metadata. One source of truth for the language, persisted across navigation and reloads. Real RTL: mirrored layout, logical CSS properties, correct arrows/icons direction. A proper Arabic typeface (Sora has no Arabic glyphs).
- **Accessibility**: WCAG AA contrast, visible focus, keyboard-operable menu, alt text, landmarks.
- **Performance**: `next/image` with correct `sizes`, no layout shift, Lighthouse ≥ 90 on mobile for performance, accessibility, best practices, SEO.
- **SEO**: per-page metadata in both languages; `hreflang` if the i18n approach allows it.

## Working rules
- First read `apps/web/AGENTS.md`: this Next.js version (16.x) differs from your training data; consult `node_modules/next/dist/docs/` before using framework APIs.
- Use the **frontend-design** skill for every design decision.
- Branch `fix/public-site-frontend` is checked out. Never push. Commit only when a task says so.
- Before reporting any implementation task done: `npm run lint` and `npm run build` pass, and fresh screenshots exist.
- Screenshots: Playwright (already a devDependency). Desktop 1440 and mobile 390, full page, EN and AR. Save under `docs/redesign/screenshots/<phase>/`. The dev server is started by the user at `http://localhost:3000`.
- Reports: concrete, with file paths and line numbers, and screenshots referenced by filename.

## Phases (director approves between each)
0. Audit — no product code changes.
1. Foundations — style isolation, design tokens, typography (EN + AR), i18n architecture.
2. Shell — header, mobile menu, language switch, footer, 404.
3. Home — section by section.
4. Inner pages — About, Divisions, Projects + case study, Insights, Contact, Careers.
5. Polish — motion, accessibility, performance, SEO, full QA in both languages.
