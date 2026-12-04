# 04 — TASK: Night run — implement Phases 1 → 5 autonomously

The owner is asleep. You run unattended in auto mode. The director checks in roughly every 45 minutes by reading `LOG.md` + screenshots and writes corrections into `DIRECTOR-NOTES.md`. **Do not wait for approval between phases** — keep going.

## Read first (in this order)
1. `00-BRIEF.md` — hard rules (scope, out-of-bounds files, quality bar).
2. `02-REPORT-AUDIT.md` — your own audit (§6 isolation plan, §9 proposals and phase plan).
3. `03-DECISIONS.md` — final decisions. **Wins over the audit.**
4. `DIRECTOR-NOTES.md` — live corrections. **Wins over everything above.**
5. `apps/web/AGENTS.md` + the Next 16 docs in `node_modules/next/dist/docs/` before using any framework API.
6. Source material: `D:\Projects\scar-drone` (sibling repo, read-only for you). Study its content files, Arabic texts, team data, fonts setup, design patterns and `public/` assets.

Use the **frontend-design** skill for every visual decision. Use the **playwright** tools to look at your work in a real browser as you build, not only at the end.

## The loop (repeat for every step of every phase)
1. Re-read `DIRECTOR-NOTES.md`. Apply every `OPEN` note first; mark it `DONE — <hash>`.
2. Implement the step (phase plan = audit §9.4, adjusted by `03-DECISIONS.md`).
3. `npm run lint` and `npm run build` must pass (from repo root).
4. Look at the result yourself with Playwright at 1440 and 390, EN and AR. Fix what fails the quality gate below before moving on.
5. At the end of each **phase**: `node scripts/capture.mjs 0<N>-phase<N>` (from `apps/web`), compare `os-login_*.png` with `00-before`, then **commit** locally on `fix/public-site-frontend`:
   `git add -A && git commit -m "redesign(phase N): <summary>"` — never include `.env`, never `git push`.
6. Append the phase entry to `LOG.md` (format in that file), then continue to the next phase immediately.

Commit more often if useful (e.g. after each Home section). Small, reviewable commits.

## Quality gate (must all be true before a phase is done)
- Looks premium at 1440 and 390 in **both** languages — would not look out of place next to apple.com / linear.app / the SCAR Drone site. If a section looks like a template, redo it.
- Arabic: `/ar/...` route, `html lang="ar" dir="rtl"`, Alexandria rendering (verify the font actually loads), mirrored layout, mirrored directional arrows, no uppercase/tracking, no English left on the page except brand names.
- No horizontal overflow at 375/390. Mobile menu: full-screen, Esc closes, focus trapped and restored, scroll locked.
- Contrast AA; visible focus states (green ring only on dark, deep green `#167A06` on light).
- `prefers-reduced-motion` disables all motion.
- `next/image` with correct `sizes`; hero image preloaded; no layout shift.
- `/os/login` screenshot identical to `00-before` (dashboard untouched).
- No invented facts: no fake clients, logos, numbers, testimonials, articles or dates. Content comes from this repo, scar-drone, or the decisions file.
- Forms: same endpoints and payload fields as today (`language` follows the page), inline validation in the page language, accessible states (loading / error / success).

## Scope reminders (from the brief + decisions)
- Allowed: everything public listed in the brief, plus new files under `src/components/public/**`, `src/styles/public/**`, `src/i18n/**`, `src/content/**`, `app/ar/**`, `app/privacy/**`, `app/team/**`, `apps/web/public/images/**`, `apps/web/public/video/**`, `scripts/capture.mjs` (extend it to the new routes), `tests/smoke.spec.ts`, and docs in `docs/redesign/**`.
- `app/layout.tsx`: fonts, head script, metadata only.
- `globals.css`: **do not edit until Phase 5**, and then only to delete dead public-only rules, verified with dashboard before/after screenshots.
- Never touch: `apps/api/**`, `infra/**`, Docker files, `next.config.ts`, any `package.json` / lockfile, `app/os/**`, `app/portal/**`, dashboard components. Never install packages. Never push, merge, rebase or reset.

## When something blocks you
Don't stop the run. Write the problem in `LOG.md` under "Known issues / needs director", choose the safest reasonable option (or skip that item), and continue with the next step. Stop only if a hard rule would have to be broken to continue at all.

## Finish
After Phase 5: run the full capture (`node scripts/capture.mjs 99-final`), write `docs/redesign/99-REPORT-FINAL.md` (what changed per page, before/after screenshot pairs, Lighthouse scores if measurable, open items for the owner), commit, then print exactly:
`Night run complete: docs/redesign/99-REPORT-FINAL.md`
