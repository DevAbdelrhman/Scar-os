# Changelog

## Unreleased

- Added Next.js robots, sitemap, manifest, Open Graph, Twitter, canonical metadata, and a branded 404 page.
- Hardened private file uploads with MIME/extension matching and filename control-character validation.
- Added role-scoped delivery progress reports for projects and departments, plus desktop/mobile Playwright smoke tests.
- Added a protected employee profile page with secure self-editing for display name and job title; email, department, start date, and roles remain read-only.
- Added 24 API tests and validated the web lint and production build.

- Redesigned the public site in SCAR GROUP's monochrome editorial direction with Sora typography, architectural photography, responsive navigation, and dedicated About, Divisions, Projects, Insights, and Contact pages.
- Matched the SCAR OS shell, sign-in page, client portal, and careers form to the same black, white, and slate visual system.
- Added published case-study listing and detail pages; unpublished work stays private, and empty project and insights views do not invent content.
- Added task completion timestamps and role-scoped employee workload reporting for open, blocked, overdue, and recent-completion counts.
- Scoped department-lead project, task, client, employee, service, support, file, attendance, dashboard, report, and assistant context to their department while retaining directly assigned and managed records.
- Added the SCAR GROUP visual identity to the public site, OS shell, login, and client portal.
- Added permission-aware editing for clients, leads, projects, tasks, departments, services, and invoices.
- Added task subtasks, dependency links, task comments, cycle checks, and task-scoped access.
- Added a proposal drafting screen with client selection and CEO/admin pricing approval.
- Added a bilingual careers application page, consent capture, private review endpoint, and status workflow.
- Added finance, client portal, private file, workflow, AI, reporting, administration, and case-study development slices.
- Updated the implementation roadmap and architecture notes to describe current behavior and known gaps.
- Verified web lint, type-check, and production build; API lint, 21 tests, and Alembic schema check pass.
- Container-based startup was not verified because Docker is unavailable in the current environment.
