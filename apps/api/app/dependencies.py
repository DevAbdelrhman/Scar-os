import secrets
from collections.abc import Callable
from datetime import UTC, datetime

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_db
from app.models import Permission, Role, User, UserSession, role_permissions, user_roles
from app.security import hash_secret


def get_current_session(request: Request, db: Session = Depends(get_db)) -> UserSession:
    raw_token = request.cookies.get(settings.cookie_name)
    if not raw_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required"
        )
    session = db.scalar(select(UserSession).where(UserSession.token_hash == hash_secret(raw_token)))
    now = datetime.now(UTC)
    expires_at = session.expires_at if session else None
    if expires_at and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=UTC)
    if not session or session.revoked_at or expires_at <= now:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired")
    request.state.auth_session = session
    return session


def get_current_user(
    auth_session: UserSession = Depends(get_current_session), db: Session = Depends(get_db)
) -> User:
    if auth_session.user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required"
        )
    user = db.get(User, auth_session.user_id)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Account is unavailable"
        )
    return user


def get_permission_keys(db: Session, user_id: int) -> list[str]:
    statement = (
        select(Permission.key)
        .join(role_permissions, role_permissions.c.permission_id == Permission.id)
        .join(Role, Role.id == role_permissions.c.role_id)
        .join(user_roles, user_roles.c.role_id == Role.id)
        .where(user_roles.c.user_id == user_id)
        .distinct()
        .order_by(Permission.key)
    )
    return list(db.scalars(statement).all())


def require_permission(permission_key: str) -> Callable:
    def permission_dependency(
        user: User = Depends(get_current_user), db: Session = Depends(get_db)
    ) -> User:
        if permission_key not in get_permission_keys(db, user.id):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Permission denied")
        return user

    return permission_dependency


def require_csrf(
    request: Request,
    auth_session: UserSession = Depends(get_current_session),
) -> UserSession:
    provided = request.headers.get("x-csrf-token", "")
    if not provided or not secrets.compare_digest(hash_secret(provided), auth_session.csrf_hash):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="CSRF validation failed")
    return auth_session
