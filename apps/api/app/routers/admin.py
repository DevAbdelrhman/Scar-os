from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_db
from app.dependencies import require_permission
from app.models import AuditLog, User

router = APIRouter(prefix="/admin", tags=["administration and security"])


@router.get("/security-summary")
def security_summary(
    actor: User = Depends(require_permission("security.read")),
) -> dict[str, bool | int | str]:
    if not any(role.key in {"CEO", "ADMIN"} for role in actor.roles):
        raise HTTPException(status_code=403, detail="Administrator access required")
    return {
        "environment": settings.app_env,
        "session_ttl_hours": settings.session_ttl_hours,
        "secure_cookie": settings.cookie_secure,
        "ai_configured": bool(settings.openai_api_key),
        "automation_configured": bool(settings.n8n_base_url and settings.n8n_webhook_secret),
        "max_upload_bytes": settings.max_upload_bytes,
    }


@router.get("/audit-logs")
def list_audit_logs(
    actor_user_id: int | None = None,
    action: str | None = None,
    limit: int = Query(default=100, ge=1, le=250),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("security.audit.read")),
):
    if not any(role.key in {"CEO", "ADMIN"} for role in actor.roles):
        raise HTTPException(status_code=403, detail="Administrator access required")
    statement = select(AuditLog).order_by(AuditLog.created_at.desc())
    if actor_user_id is not None:
        statement = statement.where(AuditLog.actor_user_id == actor_user_id)
    if action:
        statement = statement.where(AuditLog.action == action)
    return db.scalars(statement.limit(limit).offset(offset)).all()
