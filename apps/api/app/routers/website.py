from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.audit import record_audit
from app.db import get_db
from app.dependencies import require_csrf, require_permission
from app.models import CareerSubmission, CaseStudy, User
from app.schemas import (
    CareerSubmissionRead,
    CareerSubmissionStatusUpdate,
    CaseStudyCreate,
    CaseStudyRead,
    CaseStudyUpdate,
)

router = APIRouter(tags=["website content"])


@router.get("/public/case-studies", response_model=list[CaseStudyRead])
def public_case_studies(
    language: str | None = None,
    db: Session = Depends(get_db),
):
    statement = (
        select(CaseStudy).where(CaseStudy.published.is_(True)).order_by(CaseStudy.created_at.desc())
    )
    if language in {"en", "ar"}:
        statement = statement.where(CaseStudy.language == language)
    return db.scalars(statement.limit(50)).all()


@router.get("/website/case-studies", response_model=list[CaseStudyRead])
def list_case_studies(
    db: Session = Depends(get_db),
    _actor: User = Depends(require_permission("website.read")),
):
    return db.scalars(select(CaseStudy).order_by(CaseStudy.created_at.desc()).limit(100)).all()


@router.post("/website/case-studies", response_model=CaseStudyRead, status_code=201)
def create_case_study(
    payload: CaseStudyCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("website.create")),
    _csrf=Depends(require_csrf),
):
    case_study = CaseStudy(**payload.model_dump(), published=False, created_by=actor.id)
    db.add(case_study)
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Case study slug already exists") from exc
    record_audit(
        db,
        request,
        action="website.case_study.create",
        resource_type="case_study",
        resource_id=case_study.id,
        actor=actor,
        details={"language": case_study.language},
    )
    db.commit()
    db.refresh(case_study)
    return case_study


@router.patch("/website/case-studies/{case_study_id}", response_model=CaseStudyRead)
def update_case_study(
    case_study_id: int,
    payload: CaseStudyUpdate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("website.update")),
    _csrf=Depends(require_csrf),
):
    case_study = db.get(CaseStudy, case_study_id)
    if not case_study:
        raise HTTPException(status_code=404, detail="Case study not found")
    changes = payload.model_dump(exclude_unset=True)
    if changes.get("published") and not any(role.key in {"CEO", "ADMIN"} for role in actor.roles):
        raise HTTPException(
            status_code=403, detail="Only a CEO or system administrator can publish content"
        )
    for key, value in changes.items():
        setattr(case_study, key, value)
    record_audit(
        db,
        request,
        action="website.case_study.update",
        resource_type="case_study",
        resource_id=case_study.id,
        actor=actor,
        details={"changed_fields": sorted(changes)},
    )
    db.commit()
    db.refresh(case_study)
    return case_study


@router.get("/website/careers", response_model=list[CareerSubmissionRead])
def list_career_submissions(
    status_filter: str | None = Query(default=None, alias="status"),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _actor: User = Depends(require_permission("careers.read")),
):
    statement = select(CareerSubmission).order_by(CareerSubmission.created_at.desc())
    if status_filter:
        statement = statement.where(CareerSubmission.status == status_filter)
    return db.scalars(statement.limit(limit).offset(offset)).all()


@router.patch("/website/careers/{submission_id}/status", response_model=CareerSubmissionRead)
def update_career_submission_status(
    submission_id: int,
    payload: CareerSubmissionStatusUpdate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("careers.update")),
    _csrf=Depends(require_csrf),
):
    submission = db.get(CareerSubmission, submission_id)
    if not submission:
        raise HTTPException(status_code=404, detail="Career submission not found")
    submission.status = payload.status
    record_audit(
        db,
        request,
        action="careers.submission.status.update",
        resource_type="career_submission",
        resource_id=submission.id,
        actor=actor,
        details={"status": payload.status},
    )
    db.commit()
    db.refresh(submission)
    return submission
