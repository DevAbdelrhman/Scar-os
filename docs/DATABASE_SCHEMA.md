# Database schema

## Conventions

- PostgreSQL is the source of truth. Schema changes are versioned with Alembic.
- Money is stored as integer minor units with an ISO currency code; never use floating point for accounting.
- Timestamps use UTC. Client and project records belong to SCAR GROUP; portal identities receive explicit client links.
- Business history is retained. Destructive deletion is restricted by foreign keys and should be replaced with archive/status transitions where records have financial or delivery history.
- Audit events store actor, action, resource, and a minimal field list. Never place passwords, session tokens, API keys, or file contents in logs.

## Initial entity groups

| Area | Tables | Key relationships |
|---|---|---|
| Identity and access | `users`, `roles`, `permissions`, `user_roles`, `role_permissions`, `user_sessions`, `auth_attempts`, `api_keys` | A user can hold multiple roles; roles grant named permissions. Sessions store hashes of random opaque tokens and CSRF values. |
| Company structure | `departments`, `employees`, `attendance_records`, `user_client_access` | Employee profiles point to internal accounts and optional departments. Client portal users link explicitly to client records. |
| CRM | `leads`, `clients`, `meetings`, `communication_records`, `public_submission_logs` | Website inquiries become leads; qualifying leads can be converted to clients. Meeting and communication records retain client/lead context. |
| Delivery | `projects`, `milestones`, `tasks`, `task_comments`, `project_comments`, `client_feedback`, `delivery_approvals` | Tasks can be nested under a parent, reference a milestone and assignee, depend on a prerequisite task, and record the current completion time. Parent and dependency chains are checked for cycles. |
| Commercial | `services`, `proposals`, `proposal_line_items`, `invoices`, `invoice_line_items`, `payments`, `expenses` | Proposals and invoices retain line items. Monetary values use integer minor units; proposal approval is audited. |
| Support and content | `support_tickets`, `file_assets`, `case_studies`, `career_submissions` | Portal tickets and private files have explicit client scope. Case studies are bilingual; career submissions contain personal data and are visible only to career reviewers. |
| Platform operations | `notifications`, `activity_events`, `audit_logs`, `automation_workflows`, `workflow_executions`, `workflow_approvals`, `ai_interactions` | Business notifications, activity, security audit, workflow execution, approval, and AI query records are separate. Workflow inputs and outputs retain summaries, not secrets. |

## Planned additions

Future schema work includes client contract/version records, report snapshots, richer automation retry/schedule records, and dedicated hiring submissions. Historical tasks already marked done before completion timestamps were introduced retain a null completion time and are excluded from recent-completion metrics. Task dependencies are currently represented as one prerequisite link per task rather than a many-to-many dependency graph.

## Client data isolation

Every client portal query must derive allowed `client_id` values from the authenticated account's `user_client_access` rows. Never accept a client ID from the browser as authorization. Project files, invoices, tickets, milestones, and feedback must be filtered by those same allowed client IDs. Add integration tests for both permitted and denied cross-client access before releasing the portal.
