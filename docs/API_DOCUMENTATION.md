# API documentation

All routes use `/api/v1`. Development exposes FastAPI OpenAPI and Swagger UI; production disables them. Request bodies use Pydantic validation. State-changing browser requests require the session CSRF token.

## Session flow

1. `GET /auth/csrf` creates or refreshes an anonymous session cookie and returns a CSRF token.
2. `POST /auth/login` requires that cookie and `X-CSRF-Token`; the response rotates the token.
3. `GET /auth/me` returns the signed-in account, roles, and effective permission keys.
4. Call `/auth/csrf` before later writes. `POST /auth/logout` revokes the session.

## Route groups

| Area | Route families | Notes |
|---|---|---|
| Health and dashboard | `GET /health`, `GET /dashboard/summary` | Dashboard metrics are filtered by role; financial totals are only returned to finance roles. |
| Identity and company | `/users`, `/users/{id}/status`, `/users/{id}/roles`, `/roles`, `/departments`, `/employees` | Permission-checked account, role, department, and employee operations. Department leads see employees and department records from their own department. |
| CRM | `/leads`, `/leads/{id}`, `/leads/{id}/convert`, `/clients`, `/clients/{id}`, `/clients/{id}/portal-users`, `/meetings`, `/communications` | Lead conversion is idempotent; portal access is explicitly linked per client. Department leads see clients linked to their department's projects or projects they directly manage. |
| Project delivery | `/projects`, `/projects/{id}`, `/projects/{id}/milestones`, `/milestones/{id}`, `/projects/{id}/comments`, `/projects/{id}/delivery-approvals`, `/tasks`, `/tasks/{id}`, `/tasks/{id}/comments` | Task parent and prerequisite chains reject cycles. Task completion times are recorded on transitions to `done` and cleared when reopened. Department leads see their department's projects and tasks plus records directly assigned to or managed by them. |
| Commercial and finance | `/services`, `/proposals`, `/proposals/{id}/approve`, `/invoices`, `/invoices/{id}`, `/invoices/{id}/items`, `/invoices/{id}/issue`, `/payments`, `/expenses`, `/attendance` | Pricing approvals are restricted to CEO/admin. Money uses integer minor units; invoice issue and payments are validated. |
| Files and support | `/files`, `/files/{id}/download`, `/files/{id}/sharing`, `/tickets`, `/tickets/{id}` | Files are private by default. Department leads are scoped to their team's files and project clients, and support tickets for their team's project clients or team members. Client downloads require an explicit share and matching portal access. |
| Client portal | `/portal/me`, `/portal/projects`, `/portal/invoices`, `/portal/files`, `/portal/tickets`, `/portal/projects/{id}/comments`, `/portal/projects/{id}/feedback`, `/portal/delivery-approvals` | Every record is scoped through the signed-in user's client links; client IDs in requests do not grant access. |
| Notifications and automation | `/notifications`, `/notifications/{id}`, `/notifications/read-all`, `/automations`, `/automations/{id}/active`, `/workflow-executions`, `/workflow-executions/{id}/decision` | n8n execution requests are signed and approval-gated actions wait for a human decision. |
| AI and reporting | `/assistant/query`, `/reports/operations`, `/reports/workload`, `/reports/finance.csv` | Workload data is company-scoped for CEO/admin, department-scoped for department leads, and self-scoped for employees. Operations metrics, dashboard cards, and AI aggregates follow the same scope. Finance export requires export permission. AI is optional and currently receives aggregate-only role-authorized context. |
| Administration and website | `/admin/security-summary`, `/admin/audit-logs`, `/website/case-studies`, `/website/careers`, `/website/careers/{id}/status`, `/public/case-studies`, `/public/leads`, `/public/careers` | Public intake is rate-limited and honeypot-protected; only published case studies are public. Career applications require consent and are only available to users with career-review permissions. |

List endpoints generally accept `limit` (1–100) and `offset`; supported routes may also accept `q`, `status`, or a parent record ID. Money values are minor units. Avoid exposing ORM exceptions, provider responses, or secrets to clients.

## Known API gaps

The API does not yet provide client contracts, API-key lifecycle management, backup operations, a durable scheduled-job queue, or broad employee/department/automation analytics. Task prerequisites currently allow one prerequisite link per task. The local file store has no malware scanning. Career submission retention still needs a documented policy. See [security](SECURITY.md) and [roadmap](ROADMAP.md) before deployment.
