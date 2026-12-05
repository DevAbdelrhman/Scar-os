# 07 — Pre-push safety check

**Verdict: SAFE TO PUSH.** The branch `fix/public-site-frontend` changes only the public website, its content and its docs. None of the off-limits areas changed: the backend, infrastructure, Docker files, package files, `next.config.ts`, `globals.css`, and the dashboard pages and components. Lint, build and all 38 Playwright tests pass. The dashboard login screen is pixel-identical to the original. `origin/main` has not moved since `6fe424d`, so there is nothing to merge and no conflicts.

Checked on 2026-12-05 against base `6fe424d` (the first commit, still `origin/main`). No product code was changed for this check.

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Scope of the diff | ✓ | 143 files changed (+11,395 / −563); none in the off-limits list. Details below. |
| 2 | Backend untouched | ✓ (tests not run) | `git diff 6fe424d..HEAD -- apps/api` is empty. pytest isn't installed here (`No module named pytest`, Python 3.13.7), and the task forbids installing packages, so the backend tests were not run. They don't need to be: no backend file changed. |
| 3 | API contract | ✓ | Same endpoints, methods and field names as at `6fe424d`. Only the two intended differences, plus a change in where case studies are fetched from. Details below. |
| 4 | Frontend health | ✓ | `npm run lint` exit 0. `npm run build` exit 0: compiled in 67 s, 48/48 static pages. `npx playwright test` (from `apps/web`): **38 passed** (3.0 min), desktop and mobile, including the original dashboard tests. |
| 5 | Dashboard still works | ✓ | Details below. |
| 6 | Nothing secret or junk committed | ✓ | Details below. |
| 7 | Clean working tree | ✓ | Details below. |
| 8 | Branch state | ✓ | `git fetch origin` done. `origin/main` is `6fe424d`, unchanged: `git log 6fe424d..origin/main` is empty. The branch is **44 commits ahead** of `origin/main` (45 with this report) and 0 behind. There is nothing to merge or rebase. |

## Check 1: paths outside the public-site folders

These are all the changed paths outside `apps/web/src/{components/public,styles/public,i18n,content,app}/`, `apps/web/public/`, `apps/web/scripts/`, `apps/web/tests/`, `docs/` and `.gitignore`:

| Path | Change | Why |
|---|---|---|
| `apps/web/src/components/public-home.tsx` | deleted | Old public home page, replaced by `components/public/pages/home-page.tsx` (commit 5922b0e). Nothing imports it: the build passes, and grep finds no references. |
| `apps/web/src/components/public-site.tsx` | deleted | Old inner public pages (about, projects, insights, contact, case study), replaced by `components/public/pages/*` (5922b0e). Nothing imports it. |
| `apps/web/src/components/career-application-form.tsx` | deleted | Old careers form, replaced by `components/public/career-form.tsx` with the same payload (check 3). Nothing imports it. |
| `apps/web/test-results/.last-run.json` | deleted | A Playwright run artefact that was committed in `6fe424d`. Removed from tracking in ef8a623. |

**Inside the allowed folders:**
- `.gitignore` adds two lines: `docs/redesign/screenshots/` and `.claude/settings.local.json`.
- `apps/web/src/app/layout.tsx` changes only fonts, metadata and the head script.
  - The script still applies the dashboard's display preferences on `/os` and `/portal`.
  - Public pages now take their language from the URL.

**Forbidden-path grep:** nothing matched. The pattern covered:
- `apps/api/`, `infra/`, `docker-compose`, `Dockerfile`
- `package.json`, `package-lock.json`, `next.config.ts`, `globals.css`
- `app/os/`, `app/portal/`
- `*-panel.tsx`, `admin-panel`, `client-portal`, `dashboard`, `login-form`, `module-view`, `os-shell`, `preferences-panel`

There is no `middleware.ts` or `proxy.ts` in the app, so no route guard changed either.

## Check 3: API contract

| Request | At `6fe424d` | Now |
|---|---|---|
| Contact form | `POST /api/v1/public/leads`, JSON: `name, company, email, phone, service, message, website` plus `language` | Same endpoint, method and fields (`lead-form.tsx`). The `website` honeypot is kept (`form-parts.tsx`). |
| Careers form | `POST /api/v1/public/careers`, JSON: `full_name, email, phone, role_interest, portfolio_url, message, website, consent` (boolean) plus `language` | Same endpoint, method and fields (`career-form.tsx`). `consent` is still sent as `values.consent === "on"`. |
| Case studies | `GET /api/v1/public/case-studies?language=<en\|ar>` | Same path and query (`content/case-studies-api.ts`). A single case study is still found by slug in that list. |

**Intended differences:**
1. `language` follows the page: `/ar/...` sends `ar`, everything else sends `en`. The old inner contact page always sent `en`.
2. Careers sends `portfolio_url` as `null` when the field is left empty, instead of `""`.
3. Case studies are now fetched by the Next server, not the browser.
   - It calls `${API_UPSTREAM}/api/v1/public/case-studies`, the same upstream and path that the `/api/*` rewrite in `next.config.ts` proxies to.
   - It times out after 2.5 s and caches for 5 minutes (it used to be `no-store`).
   - The contract is the same. The visible effect is that a story published in the dashboard can take up to 5 minutes to appear on the site.

The smoke test "contact form … posts the same payload fields" checks the exact key set `company, email, language, message, name, phone, service, website`, and it passes.

## Check 5: dashboard

- **`/os/login`:** 0 pixels differ from `00-before/os-login_1440.png` and `os-login_390.png`, at 1440 × 900 and 390 × 844. There were no console errors.
- **Behaviour without a session:** the same as at `6fe424d`. The `app/os`, `app/portal` and dashboard component files are byte-identical, and so is `next.config.ts`.

  | Route | Status | Result |
  |---|---|---|
  | `/os` | 200 | Client redirect to `/os/login` (login form shown) |
  | `/os/profile` | 200 | Client redirect to `/os/login` |
  | `/os/team` | 200 | Client redirect to `/os/login` |
  | `/portal` | 200 | Renders the client-portal shell |

- **Console errors on those pages:** they are all `500` responses from the API calls `/api/v1/auth/me`, `/api/v1/dashboard/summary` and `/api/v1/portal/me`.
  - The dev log shows the cause: `Failed to proxy http://127.0.0.1:8000/... ECONNREFUSED`. The backend isn't running on this machine.
  - The dashboard code that makes these calls is unchanged, so this isn't caused by the branch. There were no JavaScript errors.
- **Note:** the owner's dev server on port 3000 was not running when this check started. Playwright timed out waiting for its own copy to start, so the dev server was started again (`npm run dev` in `apps/web`) for checks 4 and 5. It is still running.

## Check 6: secrets, junk and binary size

**Secrets:** none found.
- File names: no `.env`, `.pem`, key or credential files in the diff.
- Added lines were searched for API keys, quoted passwords, long tokens, private-key headers and common key prefixes (`sk-`, `ghp_`, `AKIA`, `xox`, `AIza`, JWT). Nothing matched.
- `docs/redesign/claude-settings.local.json` is a documentation copy of the run's permission rules: a deny list plus one local folder path. It holds no secret.
- `.env` is gitignored and not tracked. `.claude/settings.local.json` is gitignored and not tracked.

**Junk:** none from this branch. `.playwright-mcp/`, `test-results/`, the screenshots and the Lighthouse reports are not tracked.
- `apps/web/tsconfig.tsbuildinfo` *is* tracked, but it was already tracked in `6fe424d`. This branch doesn't change it; the local change from builds is not committed.

**Binary files added or changed:** 51 files, **20.32 MB**.
- By type: 17 jpg (14.07 MB), 30 webp (4.13 MB), 2 webm (1.17 MB), 2 mp4 (0.96 MB).
- Largest five:
  1. `apps/web/public/images/scar/gen/div-ai.jpg`: 2.96 MB
  2. `apps/web/public/images/scar/gen/hero-mobile.jpg`: 2.79 MB
  3. `apps/web/public/images/scar/gen/div-digital.jpg`: 2.72 MB
  4. `apps/web/public/images/scar/gen/hero-desktop.jpg`: 2.58 MB
  5. `apps/web/public/images/scar/gen/div-creative.jpg`: 2.17 MB
- These are the director's source images. Visitors get resized versions through `next/image`, but the repo grows by about 20 MB. That doesn't block the push.

## Check 7: working tree

`git status` after the checks:

| Path | Status | Action |
|---|---|---|
| `package-lock.json` | modified | Pre-existing; stays out. |
| `apps/web/tsconfig.tsbuildinfo` | modified | Build output; stays out. |
| `apps/web/next-env.d.ts` | modified | Next rewrites it when switching between `next dev` and `next build` (`.next/types` ↔ `.next/dev/types`). The committed copy is the same as in `6fe424d`. Stays out. |
| `.playwright-mcp/` | untracked | Local tool output; not committed. |
| `apps/web/test-results/` | untracked | Local tool output; not committed. |
| `docs/redesign/06-TASK-AR-FONT.md` | untracked | The director's next task, not done yet. Left out on purpose so the push doesn't carry an open task file. |

This report and `07-TASK-PRE-PUSH-CHECK.md` are committed (`docs: pre-push safety check`). Nothing else is uncommitted.

## How to push and open the PR (owner)

From the repo root:

```bash
git status                     # expect only package-lock.json, tsconfig.tsbuildinfo, next-env.d.ts and local tool folders
git log --oneline origin/main..HEAD | wc -l     # 45
git push -u origin fix/public-site-frontend
```

Then open the pull request, either with the GitHub CLI:

```bash
gh pr create --repo DevAbdelrhman/Scar-os --base main --head fix/public-site-frontend \
  --title "Public website redesign (EN + /ar)" \
  --body "Public-site redesign: new Home and inner pages, Arabic under /ar, same API contracts, dashboard untouched. Review guide: docs/redesign/99-REPORT-FINAL.md; safety check: docs/redesign/07-PRE-PUSH-CHECK.md."
```

or in the browser: https://github.com/DevAbdelrhman/Scar-os/compare/main...fix/public-site-frontend
