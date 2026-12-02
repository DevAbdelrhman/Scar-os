from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.audit import record_audit
from app.db import get_db
from app.dependencies import require_csrf, require_permission
from app.models import Notification, User
from app.schemas import NotificationMarkRead, NotificationRead

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=list[NotificationRead])
def list_notifications(
    unread_only: bool = False,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("notifications.read")),
):
    statement = (
        select(Notification)
        .where(Notification.user_id == actor.id)
        .order_by(Notification.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    if unread_only:
        statement = statement.where(Notification.read_at.is_(None))
    return db.scalars(statement).all()


@router.patch("/{notification_id}", response_model=NotificationRead)
def mark_notification_read(
    notification_id: int,
    payload: NotificationMarkRead,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("notifications.update")),
    _csrf=Depends(require_csrf),
):
    item = db.scalar(
        select(Notification).where(
            Notification.id == notification_id,
            Notification.user_id == actor.id,
        )
    )
    if not item:
        raise HTTPException(status_code=404, detail="Notification not found")
    item.read_at = datetime.now(UTC) if payload.read else None
    record_audit(
        db,
        request,
        action="notifications.read.update",
        resource_type="notification",
        resource_id=item.id,
        actor=actor,
        details={"read": payload.read},
    )
    db.commit()
    db.refresh(item)
    return item


@router.post("/read-all", status_code=204)
def mark_all_notifications_read(
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("notifications.update")),
    _csrf=Depends(require_csrf),
):
    now = datetime.now(UTC)
    items = db.scalars(
        select(Notification).where(
            Notification.user_id == actor.id,
            Notification.read_at.is_(None),
        )
    ).all()
    for item in items:
        item.read_at = now
    record_audit(
        db,
        request,
        action="notifications.read_all",
        resource_type="notification",
        resource_id=actor.id,
        actor=actor,
        details={"count": len(items)},
    )
    db.commit()
