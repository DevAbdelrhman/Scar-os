# Development guide

## Workflow

1. Read the relevant module docs and models before changing behavior.
2. Make each feature pass through schema validation, permission checks, service logic, persistence, audit, API response, and UI.
3. Add or update Alembic migrations; never edit a migration that has shipped.
4. Add tests for validation, access rules, successful operations, and denied operations.
5. Run API tests and linting, then web lint and production build.
6. Update the root docs and changelog when behavior or architecture changes.

## Conventions

- Keep FastAPI routers thin; move complex workflows into domain service modules.
- Keep ORM models internal; serialize through Pydantic response schemas.
- Use aware UTC datetimes and integer minor units for monetary values.
- Use explicit permissions such as `projects.update`; never authorize by hiding controls in React.
- Scope every client portal read and file operation from the authenticated server-side membership.
- Do not log secret or free-text content unnecessarily. Use structured, minimal audit details.
- Keep external integrations behind adapters and environment-based configuration.
- Use reversible choices for unclear requirements and document material decisions.

## Local commands

- API: `cd apps/api && python -m pip install -e ".[dev]" && alembic upgrade head && pytest && ruff check app tests`
- Web: `cd apps/web && npm install && npm run lint && npm run build`
- Full stack: `docker compose up --build`
