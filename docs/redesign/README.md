# SCAR GROUP — Public Site Redesign Workspace

This folder is the shared channel between:
- **Director** (Claude, in chat with Mohamed) — writes the brief and the task files.
- **Implementer** (Claude Code, running in this repo) — executes one task at a time and writes a report back here.

## The loop
1. Director writes `NN-TASK-<name>.md`.
2. Claude Code reads `00-BRIEF.md` + the task, does ONLY that task, writes `NN-REPORT-<name>.md`, then **stops**.
3. Director reads the report + screenshots, approves or corrects, writes the next task.

## Files
| File | Owner | Purpose |
|---|---|---|
| `00-BRIEF.md` | Director | Vision, scope, hard rules. Always applies. |
| `01-TASK-AUDIT.md` | Director | Current task: full audit, no redesign yet. |
| `02-REPORT-AUDIT.md` | Claude Code | Audit output. |
| `screenshots/` | Claude Code | Playwright captures per phase (gitignored). |
| `03-DECISIONS.md` | Director | Final decisions (answers to the audit's open questions). Wins over the audit. |
| `04-TASK-NIGHT-RUN.md` | Director | Autonomous run of Phases 1-5. |
| `DIRECTOR-NOTES.md` | Director | Live corrections during the run. Read before every step. Wins over everything. |
| `LOG.md` | Claude Code | Append-only progress log, one entry per step/phase. |
| `claude-settings.local.json` | Director | Permission guard rails; copied to `.claude/settings.local.json`. |

Never start a task that has no TASK file. If something in a task is unclear or conflicts with the brief, write the question in the report and stop.
