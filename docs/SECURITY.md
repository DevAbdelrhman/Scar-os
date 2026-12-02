# Security

## Implemented in the foundation

- Password hashing through Argon2id via `pwdlib`; passwords are never returned by the API.
- Opaque random server-side sessions; only SHA-256 token hashes are stored. Cookies are HttpOnly, SameSite=Lax, path-scoped, and configurable as Secure.
- Per-session CSRF token rotation for browser write requests.
- Role-based permissions enforced in the API. Department leads are scoped to their own department for projects, team tasks, clients, employees, services, support, files, attendance, reporting, dashboard metrics, and AI context; directly managed or assigned work remains accessible.
- Employee task and project reads are scoped to records they own, create, or manage.
- Failed-login throttling in the database and Nginx edge limits for login and public lead intake.
- Pydantic validation, trusted-host checks, security response headers, and generic 500 responses.
- Security audit records for sign-in and important user/client/project/task/team/finance changes.
- Secrets are environment-configured; `.env` is ignored by Git. Bootstrap requires an interactive password and is limited to an empty user table.

## Required before production

The application now rejects production startup with SQLite, a default session secret, insecure cookies, unsafe trusted hosts, or relative upload storage. These checks reduce unsafe configuration, but they do not replace PostgreSQL, HTTPS, secret management, private object storage, scanning, backups, or an independent review.

1. Set unique secrets, `APP_ENV=production`, and `COOKIE_SECURE=true`; review trusted hostnames.
2. Terminate TLS at a managed load balancer or hardened Nginx and enable HSTS after HTTPS is verified.
3. Use managed PostgreSQL with private networking, least-privilege credentials, encryption at rest, automated backups, and tested restore procedures.
4. Replace local upload storage with private object storage; add malware scanning, size/type allowlists, and authorization tests before enabling client downloads.
5. Add centralized secret storage, log access policy, alerting, dependency scanning, container scanning, and security incident response.
6. Add data-retention and privacy rules for contact requests, career applications, audit events, sessions, AI prompts, and files. Career application access is permission-restricted, but the retention period and hiring privacy notice still need review.
7. Run independent security review and authorization tests, especially for cross-client access, role changes, exports, and account recovery.

## Sensitive action policy

Contracts, pricing, proposals, client-facing publications, final delivery, finance decisions, and security-impacting actions require a human approval record. Automation and AI must not bypass API permissions or act on data outside the current user's scope.

## Important limitation

This is an early development foundation, not a security certification. The client portal, file storage workflow, AI tools, automation execution, recovery flows, and production infrastructure are not ready for sensitive production data.
