# SCAR OS

SCAR OS is the internal operating platform for SCAR GROUP: one company-wide system for clients, projects, people, delivery, finance, automation, and reporting. It is designed as a modular monolith so the team can start with clear boundaries without the cost of operating separate services.

## Current implementation

The repository now contains a working development foundation and operational slices across the internal OS and public site. The API uses FastAPI, SQLAlchemy, and Alembic; the web application uses Next.js, React, and TypeScript. PostgreSQL is the target database, and tests also exercise the SQLite development setup.

- **Identity and access:** server-side sessions, CSRF protection, role and permission checks, audit records, and interactive first-admin setup.
- **Operations:** leads, clients, projects, milestones, project comments, task subtasks and prerequisite chains, task comments, departments, employees, services, and user role assignment.
- **Finance and client work:** invoices and line items, payments, expenses, proposals with approval, meetings, communications, attendance, tickets, and operations/finance reports.
- **Files and client portal:** private local file storage, administrator-controlled client sharing, client-scoped project/invoice/file/support views, comments, feedback, and delivery decisions.
- **Platform:** signed n8n webhook execution and approval records, aggregate-only AI assistant integration when configured, notifications, audit/security views, and bilingual case-study publishing.
- **Public site:** responsive English/Arabic agency landing page, service and department content, team list, case-study display, CRM-connected inquiry intake, and a private-review careers application flow.

These are development-stage capabilities, not a production-ready release. The [roadmap](docs/ROADMAP.md) distinguishes implemented behavior from remaining requirements; the [security notes](docs/SECURITY.md) list deployment controls still needed.

## Requirements

- Docker Compose for the full local stack, or Node.js 20.9+ and Python 3.12+ for individual services.
- Copy `.env.example` to `.env` and replace the placeholder secrets before starting the stack.
- Never use the example values in a shared or production environment.

## Run locally with Docker

1. Copy `.env.example` to `.env` and set a long random `POSTGRES_PASSWORD` and `SESSION_SECRET`.
2. Run `docker compose up --build -d`.
3. Run migrations and seed the built-in roles: `docker compose exec api alembic upgrade head` and `docker compose exec api python -m app.cli.seed_roles`.
4. Create the first CEO account interactively: `docker compose exec api python -m app.cli.create_admin`.
5. Open `http://localhost:3000`.

There is no seeded business data or default administrator credential.

## Repository map

- `apps/web`: Next.js public site and internal operations UI.
- `apps/api`: FastAPI modular monolith, ORM models, migrations, and API tests.
- `infra`: reverse proxy and deployment configuration.
- `docs`: architecture, data model, API, security, deployment, development, roadmap, and release notes.

## Commands

- `docker compose up --build`: start PostgreSQL, API, and web.
- `docker compose exec api pytest`: run API tests.
- `npm run build`: build the web application.
- `npm run lint`: lint the web application.

Read `docs/SECURITY.md` before exposing any service outside a trusted development machine.
# Scar-os
