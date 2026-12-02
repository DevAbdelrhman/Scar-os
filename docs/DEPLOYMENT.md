# Deployment

## Local stack

1. Copy `.env.example` to `.env`; replace the database and session placeholders.
2. Run `docker compose up --build -d`. PostgreSQL health checks gate API startup.
3. Initialize the schema with Alembic and seed built-in roles, then create the first CEO interactively; see the root README.
4. Open the local reverse proxy at `http://localhost:8080` or Next.js directly at `http://localhost:3000`.

## Production outline

- Run web and API containers on private subnets; expose only a TLS load balancer or hardened Nginx.
- Use managed PostgreSQL in a private network. Do not expose database ports publicly.
- Use private object storage for client files; the current local volume is for development only.
- Inject secrets from a managed secret store. Never bake `.env` into images or source control.
- Pin image digests and dependency lockfiles after review. Build and scan images in CI.
- Configure log shipping without request bodies, passwords, session cookies, or file contents.
- Enable database backup/PITR and test restoration before storing business records.
- Run migrations as a one-time release step; application instances should not race to modify the schema.
- Add autoscaling, resource limits, readiness checks, TLS renewal, monitoring, and rollback procedures before serving production traffic.

The Compose file is a development baseline, not a production deployment recipe. No production credentials or client data should be entered into the current deployment.
