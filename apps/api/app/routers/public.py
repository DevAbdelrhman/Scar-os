from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_db
from app.models import CareerSubmission, Lead, PublicSubmissionLog
from app.schemas import CareerSubmissionCreate, MessageResponse, PublicLeadSubmission
from app.security import hash_secret

router = APIRouter(prefix="/public", tags=["public website"])


def _register_public_submission(request: Request, db: Session, email: str) -> datetime:
    ip = request.client.host if request.client else "unknown"
    ip_hash = hash_secret(f"{settings.session_secret}:{ip}")
    email_hash = hash_secret(f"{settings.session_secret}:{email}")
    now = datetime.now(UTC)
    window_start = now - timedelta(minutes=10)
    recent = (
        db.scalar(
            select(func.count(PublicSubmissionLog.id)).where(
                PublicSubmissionLog.created_at >= window_start,
                or_(
                    PublicSubmissionLog.ip_hash == ip_hash,
                    PublicSubmissionLog.email_hash == email_hash,
                ),
            )
        )
        or 0
    )
    if recent >= 5:
        raise HTTPException(
            status_code=429,
            detail="Please wait before sending another request.",
            headers={"Retry-After": "600"},
        )
    db.execute(
        delete(PublicSubmissionLog).where(PublicSubmissionLog.created_at < now - timedelta(days=30))
    )
    db.add(PublicSubmissionLog(ip_hash=ip_hash, email_hash=email_hash))
    return now


@router.post("/leads", response_model=MessageResponse, status_code=202)
def submit_public_lead(
    payload: PublicLeadSubmission,
    request: Request,
    db: Session = Depends(get_db),
) -> MessageResponse:
    # Honeypot submissions receive the normal response without being stored.
    if payload.website and payload.website.strip():
        return MessageResponse(message="Request received")

    email = str(payload.email).strip().lower()
    _register_public_submission(request, db, email)
    details = [
        f"Service of interest: {payload.service.strip()}" if payload.service else None,
        payload.message.strip(),
    ]
    lead = Lead(
        name=payload.name.strip(),
        company_name=payload.company.strip() if payload.company else None,
        email=email,
        phone=payload.phone.strip() if payload.phone else None,
        source="public_website",
        status="new",
        notes="\n\n".join(value for value in details if value),
    )
    db.add(lead)
    db.commit()
    return MessageResponse(message="Request received")


@router.post("/careers", response_model=MessageResponse, status_code=202)
def submit_career_application(
    payload: CareerSubmissionCreate,
    request: Request,
    db: Session = Depends(get_db),
) -> MessageResponse:
    if payload.website and payload.website.strip():
        return MessageResponse(message="Application received")
    if not payload.consent:
        raise HTTPException(status_code=422, detail="Consent is required to submit an application")

    email = str(payload.email).strip().lower()
    consented_at = _register_public_submission(request, db, email)
    db.add(
        CareerSubmission(
            full_name=payload.full_name.strip(),
            email=email,
            phone=payload.phone.strip() if payload.phone else None,
            role_interest=payload.role_interest.strip(),
            portfolio_url=str(payload.portfolio_url) if payload.portfolio_url else None,
            message=payload.message.strip(),
            language=payload.language,
            status="new",
            consented_at=consented_at,
        )
    )
    db.commit()
    return MessageResponse(message="Application received")
