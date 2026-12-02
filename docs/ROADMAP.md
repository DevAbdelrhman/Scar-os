# Development roadmap

## Current status

- **Phase 0 — Repository audit:** The workspace was confirmed not to contain an existing SCAR OS codebase or GitHub remote. Work proceeded as a new local repository after the user asked to start a new one.
- **Phase 1 — Architecture & foundation:** Implemented development foundation: modular FastAPI API, Next.js web app, SQLAlchemy/Alembic schema, PostgreSQL Compose configuration, sessions, CSRF, RBAC, audit events, CI, and bootstrap commands. Production deployment and PostgreSQL-container verification remain.
- **Phase 2 — Core operations:** CRUD slices exist for users and roles, departments, employees, leads, clients, projects, milestones, project comments, tasks with subtasks and prerequisite chains, task comments, services, invoices, and public lead intake. The web UI supports common record creation and selected edits. Role-scoped workload and delivery progress reports cover open, blocked, overdue, completed, project progress, and department summaries. Client contracts/documents, archival workflows, richer search/filtering, and broader team performance views remain.
- **Phase 3 — Automation:** Workflow records, signed n8n webhook calls, execution records, human decision handling, bounded retry/recovery controls, failure notifications, and an execution panel exist. Durable scheduling, external alert channels, more built-in triggers/actions, and a worker-based queue remain.
- **Phase 4 — AI integration:** Optional OpenAI Responses API integration is implemented with aggregate-only context, per-user request limits, and interaction audit. Record-level summaries, document analysis, broader permission-aware retrieval, provider fallback, and evaluation remain.
- **Phase 5 — Finance & client portal:** Invoice issuing/line items, payments, expenses, proposals and approval, finance CSV export, portal access assignment, client-scoped project updates/files/tickets/feedback/delivery decisions are implemented. Profit and department finance analysis, reconciliation, contract handling, malware scanning, and production object storage remain.
- **Phase 6 — Public website:** A responsive bilingual agency landing page, CRM-connected contact intake, bilingual case-study publishing, robots/sitemap/manifest metadata, branded not-found handling, and a careers application workflow with consent and restricted review access exist. Dedicated service/department/project SEO pages, data-retention review, richer CMS workflows, and content approval controls remain.
- **Phase 7 — Testing & production:** API tests, upload MIME/signature validation, production settings validation, self-service password change, desktop/mobile browser smoke tests, web lint/build/type checks, migration checks, and GitHub Actions CI exist. Managed PostgreSQL integration execution, broader end-to-end coverage, performance and independent security reviews, monitoring, private object storage, malware scanning, backup/restore drills, and production deployment remain.

## Next implementation sequence

1. Complete record editing and daily-use flows across core modules; broaden team performance measures beyond task counts.
2. Expand reporting with project progress, employee and department measures, and automation outcomes while preserving role scope.
3. Add client contracts/documents and formal proposal/client publication approval workflows.
4. Harden automation retries, scheduling, alerts, and failure recovery around signed n8n execution.
5. Add document-aware AI only after permission-scoped retrieval, privacy controls, and evaluation are in place.
6. Complete separate SEO-friendly public pages; review Arabic content, careers data retention, and consent requirements.
7. Move file storage to private object storage and add upload allowlists and malware scanning before client sharing.
8. Verify on PostgreSQL, add browser and security tests, and prepare monitoring, backups, restore drills, and production deployment.

## Acceptance rule

Do not mark a module complete because a page, model, or navigation link exists. Completion requires working operations, authorization, validation, audit where relevant, tests, and user-facing error/loading/empty states.
