import logging
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.config import settings
from app.routers import (
    admin,
    assistant,
    auth,
    automations,
    dashboard,
    files,
    finance,
    notifications,
    operations,
    portal,
    public,
    reports,
    tickets,
    website,
)

logging.basicConfig(
    level=getattr(logging, "INFO", logging.INFO),
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
logger = logging.getLogger("scar_os.api")


class ResponseSecurityHeaders(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        request_id = request.headers.get("x-request-id") or str(uuid4())
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        if request.url.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        return response


def create_app() -> FastAPI:
    production = settings.app_env == "production"
    application = FastAPI(
        title="SCAR OS API",
        version="0.1.0",
        docs_url=None if production else "/docs",
        redoc_url=None if production else "/redoc",
        openapi_url=None if production else "/openapi.json",
    )
    application.add_middleware(ResponseSecurityHeaders)
    application.add_middleware(TrustedHostMiddleware, allowed_hosts=settings.trusted_hosts)
    application.include_router(auth.router, prefix="/api/v1")
    application.include_router(dashboard.router, prefix="/api/v1")
    application.include_router(operations.router, prefix="/api/v1")
    application.include_router(finance.router, prefix="/api/v1")
    application.include_router(files.router, prefix="/api/v1")
    application.include_router(portal.router, prefix="/api/v1")
    application.include_router(notifications.router, prefix="/api/v1")
    application.include_router(automations.router, prefix="/api/v1")
    application.include_router(assistant.router, prefix="/api/v1")
    application.include_router(reports.router, prefix="/api/v1")
    application.include_router(tickets.router, prefix="/api/v1")
    application.include_router(admin.router, prefix="/api/v1")
    application.include_router(website.router, prefix="/api/v1")
    application.include_router(public.router, prefix="/api/v1")

    @application.get("/api/v1/health", tags=["health"])
    def health() -> dict[str, str]:
        return {"status": "ok", "service": "scar-os-api"}

    @application.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception):
        logger.exception(
            "Unhandled API exception request_id=%s", getattr(request.state, "request_id", "unknown")
        )
        return JSONResponse(status_code=500, content={"detail": "Internal server error"})

    return application


app = create_app()
