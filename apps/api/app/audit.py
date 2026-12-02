from fastapi import Request
from sqlalchemy.orm import Session

from app.models import AuditLog, User


def record_audit(
    db: Session,
    request: Request,
    *,
    action: str,
    resource_type: str,
    resource_id: int | str | None,
    actor: User | None,
    details: dict | None = None,
) -> None:
    client_ip = request.client.host if request.client else None
    db.add(
        AuditLog(
            actor_user_id=actor.id if actor else None,
            action=action,
            resource_type=resource_type,
            resource_id=str(resource_id) if resource_id is not None else None,
            ip_address=client_ip,
            details=details or {},
        )
    )
