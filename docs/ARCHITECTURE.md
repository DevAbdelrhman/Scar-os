# SCAR OS architecture

## Design choice

SCAR OS starts as a modular monolith. The API and web app deploy as separate processes, while domain modules share one PostgreSQL database and one deployment boundary. A module can be extracted only when load, reliability, or ownership justifies the operating cost.

```mermaid
flowchart LR
  Browser[Employees and clients] --> Proxy[Nginx reverse proxy]
  Proxy --> Web[Next.js public site and OS UI]
  Proxy --> API[FastAPI modular monolith]
  Web --> API
  API --> DB[(PostgreSQL)]
  API --> Files[Private local file storage]
  API --> N8N[n8n via signed webhook requests]
  API --> AI[Optional OpenAI Responses API]
```

## Boundaries

- **Web:** separate public marketing routes and internal `/os` routes in the same Next.js application. API authorization remains the source of truth; hiding a route in the UI never grants or denies data access.
- **API:** modular FastAPI application. Authentication, permissions, audit, configuration, and database access are shared infrastructure; CRM, clients, projects, work, people, services, finance, files, automation, AI, and reporting own their schemas and services.
- **Database:** PostgreSQL with Alembic migrations. Use transactions for multi-record business actions and integer minor units for money.
- **Automation:** n8n is an external workflow runner. SCAR OS stores workflows, approval state, execution records, and signed webhook requests. Durable scheduling, bounded retries, and alerting remain to be built.
- **AI:** the optional provider adapter currently sends only aggregate counts authorized for the signed-in user's role. It has no record-level retrieval or write tools.
- **Files:** uploads use private local storage with random internal keys and API authorization. Malware scanning, MIME allowlists, private object storage, and short-lived signed links remain production work.
- **Notifications and background work:** user notifications and workflow execution records exist. A durable job queue for reminders and scheduled reports remains future work.
- **Public website:** separate route and content access from internal operations. Public lead intake writes only a validated CRM lead.

## Request path

The browser uses a same-origin API path through Nginx. Nginx applies edge rate limits, forwards the request to FastAPI or Next.js, and terminates TLS in deployment. The API validates the session, CSRF token for state-changing browser requests, role permissions, input schema, and record scope before touching business data.

## Current implementation boundary

The current development code provides cookie sessions, CSRF validation, role permissions, security audit events, CRM/project/task/team/service/invoice operations, finance records and reports, client portal workflows, private local files, notifications, signed workflow execution, aggregate-only AI queries, case-study content, and a bilingual public landing page. Some areas have API workflows but limited editing or reporting in the UI; no module should be treated as production-ready solely because its model or route exists.
