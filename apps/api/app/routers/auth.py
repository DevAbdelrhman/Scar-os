import secrets
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, File, HTTPException, Request, Response, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.audit import record_audit
from app.config import settings
from app.db import get_db
from app.dependencies import (
    get_current_user,
    get_permission_keys,
    require_csrf,
)
from app.models import AuthAttempt, Department, Employee, User, UserSession
from app.schemas import (
    CsrfResponse,
    LoginRequest,
    MessageResponse,
    PasswordChange,
    ProfileRead,
    ProfileUpdate,
    UserRead,
)
from app.security import hash_password, hash_secret, new_secret, verify_password
from app.storage import object_path

router = APIRouter(prefix="/auth", tags=["authentication"])


def _set_session_cookie(response: Response, token: str, expires_at: datetime) -> None:
    max_age = max(0, int((expires_at - datetime.now(UTC)).total_seconds()))
    response.set_cookie(
        key=settings.cookie_name,
        value=token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        path="/",
        max_age=max_age,
    )


def _user_read(db: Session, user: User) -> UserRead:
    return UserRead(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        is_active=user.is_active,
        profile_photo_url="/api/v1/auth/profile/photo" if user.profile_photo_key else None,
        roles=sorted(role.key for role in user.roles),
        permissions=get_permission_keys(db, user.id),
    )


@router.get("/csrf", response_model=CsrfResponse)
def get_csrf_token(
    request: Request, response: Response, db: Session = Depends(get_db)
) -> CsrfResponse:
    raw_token = request.cookies.get(settings.cookie_name)
    session = None
    if raw_token:
        session = db.scalar(
            select(UserSession).where(UserSession.token_hash == hash_secret(raw_token))
        )
    now = datetime.now(UTC)
    expiry = session.expires_at if session else None
    if expiry and expiry.tzinfo is None:
        expiry = expiry.replace(tzinfo=UTC)
    if session and (session.revoked_at or expiry <= now):
        session = None

    if session:
        session.expires_at = now + timedelta(hours=settings.session_ttl_hours)
        token = raw_token
    else:
        token = new_secret()
        session = UserSession(
            token_hash=hash_secret(token),
            csrf_hash="pending",
            expires_at=now + timedelta(hours=settings.session_ttl_hours),
        )
        db.add(session)
        db.flush()

    csrf_token = new_secret()
    session.csrf_hash = hash_secret(csrf_token)
    db.commit()
    _set_session_cookie(response, token, session.expires_at)
    response.headers["Cache-Control"] = "no-store"
    return CsrfResponse(csrf_token=csrf_token)


@router.post("/login", response_model=UserRead)
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    auth_session: UserSession = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> UserRead:
    email = str(payload.email).strip().lower()
    ip_address = request.client.host if request.client else "unknown"
    cutoff = datetime.now(UTC) - timedelta(minutes=settings.login_window_minutes)
    failed_attempts = (
        db.scalar(
            select(func.count(AuthAttempt.id)).where(
                AuthAttempt.succeeded.is_(False),
                AuthAttempt.created_at >= cutoff,
                or_(AuthAttempt.email == email, AuthAttempt.ip_address == ip_address),
            )
        )
        or 0
    )
    if failed_attempts >= settings.login_attempt_limit:
        raise HTTPException(status_code=429, detail="Too many login attempts. Try again later.")

    user = db.scalar(select(User).where(func.lower(User.email) == email))
    valid = bool(user and user.is_active and verify_password(payload.password, user.password_hash))
    db.add(AuthAttempt(email=email, ip_address=ip_address, succeeded=valid))
    if not valid:
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password"
        )

    assert user is not None
    auth_session.user_id = user.id
    auth_session.expires_at = datetime.now(UTC) + timedelta(hours=settings.session_ttl_hours)
    new_csrf = new_secret()
    auth_session.csrf_hash = hash_secret(new_csrf)
    record_audit(
        db, request, action="auth.login", resource_type="user", resource_id=user.id, actor=user
    )
    db.commit()
    raw_token = request.cookies[settings.cookie_name]
    _set_session_cookie(response, raw_token, auth_session.expires_at)
    response.headers["X-CSRF-Token"] = new_csrf
    response.headers["Cache-Control"] = "no-store"
    return _user_read(db, user)


@router.post("/password/change", response_model=MessageResponse)
def change_password(
    payload: PasswordChange,
    request: Request,
    db: Session = Depends(get_db),
    auth_session: UserSession = Depends(require_csrf),
) -> MessageResponse:
    user = db.get(User, auth_session.user_id) if auth_session.user_id else None
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status_code=401, detail="Current password is incorrect")
    if payload.current_password == payload.new_password:
        raise HTTPException(status_code=422, detail="New password must be different")

    user.password_hash = hash_password(payload.new_password)
    db.execute(
        UserSession.__table__.update()
        .where(
            UserSession.user_id == user.id,
            UserSession.id != auth_session.id,
            UserSession.revoked_at.is_(None),
        )
        .values(revoked_at=datetime.now(UTC))
    )
    record_audit(
        db,
        request,
        action="auth.password.change",
        resource_type="user",
        resource_id=user.id,
        actor=user,
        details={"other_sessions_revoked": True},
    )
    db.commit()
    return MessageResponse(message="Password changed. Other sessions were signed out.")


@router.post("/logout", response_model=MessageResponse)
def logout(
    request: Request,
    response: Response,
    auth_session: UserSession = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> MessageResponse:
    actor = db.get(User, auth_session.user_id) if auth_session.user_id else None
    record_audit(
        db,
        request,
        action="auth.logout",
        resource_type="user",
        resource_id=auth_session.user_id,
        actor=actor,
    )
    auth_session.revoked_at = datetime.now(UTC)
    db.commit()
    response.delete_cookie(
        key=settings.cookie_name,
        path="/",
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
    )
    return MessageResponse(message="Signed out")


@router.get("/me", response_model=UserRead)
def me(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> UserRead:
    return _user_read(db, user)


@router.get("/profile", response_model=ProfileRead)
def profile(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileRead:
    employee = db.scalar(select(Employee).where(Employee.user_id == user.id))
    department = (
        db.get(Department, employee.department_id)
        if employee and employee.department_id
        else None
    )
    department_key = (
        department.name.lower().replace("scar ", "", 1).replace(" ", "-")
        if department
        else None
    )
    return ProfileRead(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        roles=sorted(role.key for role in user.roles),
        department_name=department.name if department else None,
        department_key=department_key,
        profile_photo_url="/api/v1/auth/profile/photo" if user.profile_photo_key else None,
        job_title=employee.job_title if employee else None,
        start_date=employee.start_date if employee else None,
    )


@router.post("/profile/photo", response_model=ProfileRead)
async def upload_profile_photo(
    request: Request,
    photo: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    _csrf=Depends(require_csrf),
) -> ProfileRead:
    content_type = (photo.content_type or "").lower()
    if content_type not in {"image/png", "image/jpeg"}:
        raise HTTPException(status_code=415, detail="Profile photo must be PNG or JPEG")

    extension = ".png" if content_type == "image/png" else ".jpg"
    object_key = f"{secrets.token_hex(32)}{extension}"
    target = object_path(object_key)
    size = 0
    sample = b""
    try:
        with target.open("xb") as output:
            while chunk := await photo.read(64 * 1024):
                size += len(chunk)
                if size > 5 * 1024 * 1024:
                    raise HTTPException(
                        status_code=413,
                        detail="Profile photo must be 5 MB or smaller",
                    )
                if len(sample) < 16:
                    sample += chunk[:16 - len(sample)]
                output.write(chunk)

        valid_signature = (
            sample.startswith(b"\x89PNG\r\n\x1a\n")
            if extension == ".png"
            else sample.startswith(b"\xff\xd8\xff")
        )
        if size == 0 or not valid_signature:
            raise HTTPException(status_code=415, detail="Profile photo content is not valid")

        old_key = user.profile_photo_key
        user.profile_photo_key = object_key
        record_audit(
            db,
            request,
            action="profile.photo.update",
            resource_type="user",
            resource_id=user.id,
            actor=user,
            details={"byte_size": size, "content_type": content_type},
        )
        db.commit()
        db.refresh(user)
        if old_key:
            try:
                object_path(old_key).unlink(missing_ok=True)
            except HTTPException:
                pass
        return profile(user=user, db=db)
    except Exception:
        target.unlink(missing_ok=True)
        raise
    finally:
        await photo.close()


@router.get("/profile/photo")
def get_profile_photo(
    user: User = Depends(get_current_user),
) -> FileResponse:
    if not user.profile_photo_key:
        raise HTTPException(status_code=404, detail="Profile photo not found")
    path = object_path(user.profile_photo_key)
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Profile photo not found")
    return FileResponse(
        path,
        media_type="image/png" if path.suffix == ".png" else "image/jpeg",
        headers={"X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store"},
    )


@router.delete("/profile/photo", response_model=ProfileRead)
def remove_profile_photo(
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    _csrf=Depends(require_csrf),
) -> ProfileRead:
    old_key = user.profile_photo_key
    if not old_key:
        raise HTTPException(status_code=404, detail="Profile photo not found")
    user.profile_photo_key = None
    record_audit(
        db,
        request,
        action="profile.photo.remove",
        resource_type="user",
        resource_id=user.id,
        actor=user,
    )
    db.commit()
    db.refresh(user)
    try:
        object_path(old_key).unlink(missing_ok=True)
    except HTTPException:
        pass
    return profile(user=user, db=db)


@router.patch("/profile", response_model=ProfileRead)
def update_profile(
    payload: ProfileUpdate,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    _csrf=Depends(require_csrf),
) -> ProfileRead:
    full_name = payload.full_name.strip()
    if len(full_name) < 2:
        raise HTTPException(
            status_code=422,
            detail="Full name must contain at least two characters",
        )

    user.full_name = full_name
    employee = db.scalar(select(Employee).where(Employee.user_id == user.id))
    if employee and payload.job_title is not None:
        employee.job_title = payload.job_title.strip()

    record_audit(
        db,
        request,
        action="profile.update",
        resource_type="user",
        resource_id=user.id,
        actor=user,
        details={"fields": ["full_name", "job_title"]},
    )
    db.commit()
    db.refresh(user)
    if employee:
        db.refresh(employee)
    return profile(user=user, db=db)
