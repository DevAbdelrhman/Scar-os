# Dashboard bugs seen during the public redesign (not fixed)

These are in dashboard code, which the redesign must not change (`04-TASK-NIGHT-RUN.md` hard rules; decision 13 in `03-DECISIONS.md`). They are logged here for the dashboard team. Line numbers are from `apps/web/src/app/globals.css` after the Phase 5.2 prune (`a3052e0`). The original lines, from the audit at `6fe424d`, are in brackets.

## 1. The logo triangle on /os/login is magenta, not SCAR green

- **Where:** `globals.css:261` (was `:439`)
  ```css
  .os-sidebar .scar-logo.inverse .scar-logo-mark, .login-card .scar-logo.inverse .scar-logo-mark { filter: invert(1); }
  ```
- **What happens:** `invert(1)` is meant to turn the white parts of the mark dark on the light card. It also inverts the green triangle `#39FF14` into magenta (`#C600EB`). The same rule affects the OS sidebar logo.
- **See:** `docs/redesign/screenshots/00-before/os-login_1440.png`. The same image is in every later capture, because `/os/login` must stay identical.
- **Suggested fix:** don't invert. Colour the strokes with `currentColor` (or set `color: var(--ink)` and let the SVG use it), and keep the triangle fill at `#39FF14`, or `#167A06` if contrast on white matters.

## 2. RTL: the sidebar and the header rows are reversed twice

- **Where:** `globals.css:612–613` (was `:844–845`)
  ```css
  html[dir="rtl"] .sidebar-nav a { flex-direction: row-reverse; }
  html[dir="rtl"] .os-topbar, html[dir="rtl"] .portal-header, html[dir="rtl"] .panel-head { flex-direction: row-reverse; }
  ```
- **What happens:** a flex row already follows `dir`, so under `dir="rtl"` it starts at the right. Adding `row-reverse` flips it back to left-to-right order. In Arabic, icons and labels in the sidebar, and the items in the top bar, portal header and panel heads, end up on the wrong sides.
- **Suggested fix:** delete both rules. Where an icon must sit at the inline end, use `margin-inline-start: auto` or logical properties rather than `row-reverse`.

Neither bug affects the public site. The public CSS is scoped to `.public-site` and does not use these classes.
