# 05 — TASK: Owner feedback + director polish (day session)

Read `00-BRIEF.md`, `03-DECISIONS.md` and the end of `DIRECTOR-NOTES.md` (N-8) first. Same rules as the night run: commit + LOG entry after every item, lint + build must pass, `/os/login` pixel-identical, `globals.css` untouched, never push.

## A. Owner feedback (highest priority)

## A0. URGENT — broken links on Arabic pages (director already patched, verify + commit first)
`isolateArabic()` wrapped Latin runs in every `ar` string, including URLs, so on `/ar` the "Visit SCAR Drone" link became `⁦https⁩://⁦scar-drone.vercel.app/ar⁩` and did not open. The director patched `isolateLatin()` in `apps/web/src/i18n/config.ts` to leave URLs, emails, `tel:`, `mailto:`, paths and `#` anchors untouched (uncommitted change in the working tree). First thing:
1. Verify on `/ar`, `/ar/projects/scar-drone`, `/ar/team/*` (all 10), `/ar/contact`, footer: no `href` contains U+2066–U+2069 (`[...document.querySelectorAll('a[href]')].filter(a=>/[\u2066-\u2069]/.test(a.getAttribute('href')))` must be empty). Check `src`/`srcset` too.
2. Add a smoke test that fails if any `href` on an `/ar` page contains a bidi isolate character.
3. Commit `fix(ar): keep URLs out of bidi isolation`.


### A1. Numbers in Arabic read backwards
The owner reads Arabic right-to-left, so a zero-padded LTR number like `01` is read as "10", and an LTR index `01 / 06` is read starting from `06`. Fix every number shown in the Arabic pages:
- **Indices, counters, step and service numbers, section rail, `N / M` labels, "3 / 6" status, the 404 mark:** in `/ar` drop the leading zero (`1` not `01`) and let index labels flow RTL so the current number sits on the right: logical text `1 / 6` inside an RTL run (do NOT wrap these in `dir="ltr"` / `unicode-bidi: isolate` in Arabic). English keeps `01 / 06` as today.
- **Keep LTR-isolated (they are correct today):** phone numbers, email, coordinates, years inside sentences, `© 2026`.
- Add a tiny helper (e.g. `formatIndex(n, total, locale)`) so every index uses one rule. Verify by eye in `/ar` (Home, About, Divisions, case study, team profile, mobile menu) at 1440 and 390 and list every place you changed in LOG.

### A2. Light sections on inner pages (rhythm, "the site must feel alive")
Home alternates dark and light; most inner pages are dark end to end. Use the **same light surface Home uses** ("What you get" / Contact) for 1–2 key sections per page so the eye gets a break, keeping the hero/intro dark:
- `/about`: "How we work" or "How a project runs" → light; recognition stays dark.
- `/divisions`: the overview index → light; alternate the division blocks dark/light (e.g. every other one) or light for the capability lists.
- `/projects` + `/projects/scar-drone`: problem/solution or "Strictly defensive" → light; keep the video hero and agents dark.
- `/team/[slug]`: the details column (focus areas, background, toolkit) → light below the dark intro.
- `/contact`, `/careers`: form area light (like Home contact), intro dark.
- `/insights`, `/privacy`: body text on light.
Rules: same tokens as Home's light sections (paper background, ink text, deep green `#167A06` for accents and focus on light), images and the green signal stay on dark. Check contrast AA and both languages.

### A3. Section rail must adapt to light sections
The side rail (`01 … 06`, the green arrow marker) looks right on dark sections, but over a light section (e.g. Home "What you get") it becomes a grey box sitting on the paper background — it looks broken. Make it surface-aware instead of carrying its own dark box:
- Mark every section with its surface (`data-surface="dark" | "light"`, set where the section is rendered, so new light sections from A2 get it automatically).
- The rail observes which section is under it (the same IntersectionObserver it already uses for the active index, or `elementFromPoint` at the rail's position) and sets `data-surface` on itself.
- **Dark:** as today. **Light:** no background box at all; numbers in ink at ~45 % opacity, the active number in full ink, the active marker in deep green `#167A06`. Hairlines/marker colours from tokens, not hard-coded.
- Cross-fade colours over ~250 ms (`transition: color, opacity`), off under reduced motion. Keep AA contrast on both surfaces.
- Same treatment for any other fixed element that can float over light sections (check the header when scrolled, the mobile menu button, back-to-top).
- Check Home, About, Divisions, case study in EN + AR at 1440 while scrolling through a dark→light→dark boundary; add before/after screenshots to LOG.

## B. Director polish (N-8)
1. Arabic bidi: "السحابة وDevOps" → "DevOps والسحابة", and "النشر وDevOps" → "DevOps والنشر" (`content/divisions.ts:114,120`) — search for any other `و` glued to a Latin word.
2. Footer wordmark: reduce the lit triangle's glow and brightness ~40% so the hero triangle stays the strongest green on the page.
3. `/ar` performance: rebuild, `next start -p 3001`, `npx lighthouse` mobile on `/ar` and `/`. If `/ar` < 90, reduce client JS on first load (defer the reveal observer / section rail until idle, check for anything hydrated that could be a server component). Record before/after.
4. Skip link: make sure it is only visible on keyboard focus (it appears in `99-final/home_en_390.png`).

## Finish
`node scripts/capture.mjs 06-polish`, append a LOG entry per item with screenshot names, commit, then print exactly:
`Polish complete: see LOG.md`
