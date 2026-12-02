from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.audit import record_audit
from app.db import get_db
from app.dependencies import require_csrf, require_permission
from app.models import (
    Client,
    ClientFeedback,
    DeliveryApproval,
    FileAsset,
    Invoice,
    Notification,
    Project,
    ProjectComment,
    Role,
    SupportTicket,
    Task,
    User,
    user_client_access,
)
from app.schemas import (
    ClientPortalUserAssign,
    DeliveryApprovalDecision,
    DeliveryApprovalRead,
    FeedbackCreate,
    FeedbackRead,
    FileRead,
    PortalClientSummary,
    PortalProfile,
    PortalProjectRead,
    ProjectCommentCreate,
    ProjectCommentRead,
    TicketCreate,
    TicketRead,
)
from app.storage import object_path

router = APIRouter(tags=["client portal"])


def _require_client_role(user: User) -> None:
    if not any(role.key == "CLIENT" for role in user.roles):
        raise HTTPException(status_code=403, detail="Client portal access required")


def _client_ids(db: Session, user: User) -> list[int]:
    return list(
        db.scalars(
            select(user_client_access.c.client_id).where(user_client_access.c.user_id == user.id)
        ).all()
    )


def _client_scope(db: Session, user: User, selected_id: int | None = None) -> int:
    _require_client_role(user)
    allowed = _client_ids(db, user)
    if selected_id is not None and selected_id not in allowed:
        raise HTTPException(status_code=404, detail="Client record not found")
    if selected_id is not None:
        return selected_id
    if len(allowed) != 1:
        raise HTTPException(status_code=422, detail="Select one of your linked client accounts")
    return allowed[0]


def _audit(
    db: Session,
    request: Request,
    actor: User,
    action: str,
    kind: str,
    record_id: int,
    details: dict | None = None,
) -> None:
    record_audit(
        db,
        request,
        action=action,
        resource_type=kind,
        resource_id=record_id,
        actor=actor,
        details=details or {},
    )


@router.post("/clients/{client_id}/portal-users", status_code=204)
def add_portal_user(
    client_id: int,
    payload: ClientPortalUserAssign,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("users.manage_roles")),
    _csrf=Depends(require_csrf),
):
    client = db.get(Client, client_id)
    user = db.get(User, payload.user_id)
    if not client or not user:
        raise HTTPException(status_code=404, detail="Client or user not found")
    if not any(role.key in {"CEO", "ADMIN"} for role in actor.roles):
        raise HTTPException(
            status_code=403, detail="Only a CEO or system administrator can manage portal access"
        )
    client_role = db.scalar(select(Role).where(Role.key == "CLIENT"))
    if not client_role:
        raise HTTPException(status_code=503, detail="Built-in client role is not seeded")
    if client_role not in user.roles:
        user.roles.append(client_role)
    already_linked = db.scalar(
        select(user_client_access.c.user_id).where(
            user_client_access.c.user_id == user.id,
            user_client_access.c.client_id == client.id,
        )
    )
    if not already_linked:
        db.execute(user_client_access.insert().values(user_id=user.id, client_id=client.id))
    _audit(db, request, actor, "client_portal.user.add", "client", client.id, {"user_id": user.id})
    db.commit()


@router.delete("/clients/{client_id}/portal-users/{user_id}", status_code=204)
def remove_portal_user(
    client_id: int,
    user_id: int,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("users.manage_roles")),
    _csrf=Depends(require_csrf),
):
    if not any(role.key in {"CEO", "ADMIN"} for role in actor.roles):
        raise HTTPException(
            status_code=403, detail="Only a CEO or system administrator can manage portal access"
        )
    link = db.execute(
        select(user_client_access.c.user_id).where(
            user_client_access.c.user_id == user_id,
            user_client_access.c.client_id == client_id,
        )
    ).first()
    if not link:
        raise HTTPException(status_code=404, detail="Portal link not found")
    db.execute(
        user_client_access.delete().where(
            user_client_access.c.user_id == user_id,
            user_client_access.c.client_id == client_id,
        )
    )
    _audit(
        db, request, actor, "client_portal.user.remove", "client", client_id, {"user_id": user_id}
    )
    db.commit()


@router.get("/portal/me", response_model=PortalProfile)
def portal_profile(
    user: User = Depends(require_permission("client_portal.read")),
    db: Session = Depends(get_db),
):
    _require_client_role(user)
    ids = _client_ids(db, user)
    clients = (
        db.scalars(select(Client).where(Client.id.in_(ids)).order_by(Client.name)).all()
        if ids
        else []
    )
    return PortalProfile(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        clients=[
            PortalClientSummary(
                id=item.id, name=item.name, company_name=item.company_name, status=item.status
            )
            for item in clients
        ],
    )


@router.get("/portal/projects", response_model=list[PortalProjectRead])
def portal_projects(
    user: User = Depends(require_permission("client_portal.read")),
    db: Session = Depends(get_db),
):
    _require_client_role(user)
    ids = _client_ids(db, user)
    if not ids:
        return []
    projects = db.scalars(
        select(Project).where(Project.client_id.in_(ids)).order_by(Project.created_at.desc())
    ).all()
    return [
        PortalProjectRead(
            id=item.id,
            name=item.name,
            status=item.status,
            start_date=item.start_date,
            due_date=item.due_date,
            created_at=item.created_at,
            updated_at=item.updated_at,
        )
        for item in projects
    ]


@router.get("/portal/invoices")
def portal_invoices(
    user: User = Depends(require_permission("client_portal.read")),
    db: Session = Depends(get_db),
):
    _require_client_role(user)
    ids = _client_ids(db, user)
    if not ids:
        return []
    return db.scalars(
        select(Invoice)
        .where(Invoice.client_id.in_(ids), Invoice.status.notin_(["draft", "void"]))
        .order_by(Invoice.created_at.desc())
    ).all()


@router.get("/portal/files", response_model=list[FileRead])
def portal_files(
    user: User = Depends(require_permission("client_portal.read")),
    db: Session = Depends(get_db),
):
    _require_client_role(user)
    ids = _client_ids(db, user)
    if not ids:
        return []
    return db.scalars(
        select(FileAsset)
        .where(FileAsset.client_id.in_(ids), FileAsset.is_client_shared.is_(True))
        .order_by(FileAsset.created_at.desc())
    ).all()


@router.get("/portal/files/{file_id}/download")
def portal_download_file(
    file_id: int,
    user: User = Depends(require_permission("client_portal.read")),
    db: Session = Depends(get_db),
):
    _require_client_role(user)
    ids = _client_ids(db, user)
    file = db.get(FileAsset, file_id)
    if not file or not file.is_client_shared or file.client_id not in ids:
        raise HTTPException(status_code=404, detail="File not found")
    path = object_path(file.object_key)
    if not path.is_file():
        raise HTTPException(status_code=404, detail="File content is unavailable")
    return FileResponse(
        path,
        media_type="application/octet-stream",
        filename=file.original_name,
        headers={"X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store"},
    )


@router.get("/portal/tickets", response_model=list[TicketRead])
def portal_tickets(
    user: User = Depends(require_permission("client_portal.read")),
    db: Session = Depends(get_db),
):
    _require_client_role(user)
    ids = _client_ids(db, user)
    if not ids:
        return []
    return db.scalars(
        select(SupportTicket)
        .where(SupportTicket.client_id.in_(ids))
        .order_by(SupportTicket.created_at.desc())
    ).all()


@router.post("/portal/tickets", response_model=TicketRead, status_code=201)
def portal_create_ticket(
    payload: TicketCreate,
    request: Request,
    user: User = Depends(require_permission("client_portal.create")),
    db: Session = Depends(get_db),
    _csrf=Depends(require_csrf),
):
    client_id = _client_scope(db, user, payload.client_id)
    ticket = SupportTicket(
        client_id=client_id,
        opened_by=user.id,
        subject=payload.subject.strip(),
        description=payload.description.strip(),
        priority=payload.priority,
        status="open",
    )
    db.add(ticket)
    db.flush()
    _audit(db, request, user, "client_portal.ticket.create", "support_ticket", ticket.id)
    client = db.get(Client, client_id)
    recipients = (
        db.scalars(
            select(User)
            .join(User.roles)
            .where(User.is_active.is_(True), Role.key.in_(["CEO", "ADMIN", "DEPARTMENT_LEAD"]))
        )
        .unique()
        .all()
    )
    for recipient in recipients:
        db.add(
            Notification(
                user_id=recipient.id,
                title="New client support ticket",
                body=f"{client.name if client else 'A client'} submitted: {ticket.subject}",
                link=f"/os/tickets?ticket={ticket.id}",
            )
        )
    db.commit()
    db.refresh(ticket)
    return ticket


@router.get("/portal/projects/{project_id}/comments", response_model=list[ProjectCommentRead])
def portal_project_comments(
    project_id: int,
    user: User = Depends(require_permission("client_portal.read")),
    db: Session = Depends(get_db),
):
    _require_client_role(user)
    ids = _client_ids(db, user)
    project = db.get(Project, project_id)
    if not project or project.client_id not in ids:
        raise HTTPException(status_code=404, detail="Project not found")
    return db.scalars(
        select(ProjectComment)
        .where(ProjectComment.project_id == project.id, ProjectComment.visibility == "client")
        .order_by(ProjectComment.created_at)
    ).all()


@router.post(
    "/portal/projects/{project_id}/comments", response_model=ProjectCommentRead, status_code=201
)
def portal_add_project_comment(
    project_id: int,
    payload: ProjectCommentCreate,
    request: Request,
    user: User = Depends(require_permission("client_portal.create")),
    db: Session = Depends(get_db),
    _csrf=Depends(require_csrf),
):
    _require_client_role(user)
    ids = _client_ids(db, user)
    project = db.get(Project, project_id)
    if not project or project.client_id not in ids:
        raise HTTPException(status_code=404, detail="Project not found")
    if payload.task_id:
        task = db.get(Task, payload.task_id)
        if not task or task.project_id != project.id:
            raise HTTPException(status_code=404, detail="Task not found")
    comment = ProjectComment(
        project_id=project.id,
        task_id=payload.task_id,
        author_user_id=user.id,
        visibility="client",
        body=payload.body.strip(),
    )
    db.add(comment)
    db.flush()
    _audit(db, request, user, "client_portal.comment.create", "project_comment", comment.id)
    db.commit()
    db.refresh(comment)
    return comment


@router.post("/portal/projects/{project_id}/feedback", response_model=FeedbackRead, status_code=201)
def portal_feedback(
    project_id: int,
    payload: FeedbackCreate,
    request: Request,
    user: User = Depends(require_permission("client_portal.create")),
    db: Session = Depends(get_db),
    _csrf=Depends(require_csrf),
):
    _require_client_role(user)
    ids = _client_ids(db, user)
    project = db.get(Project, project_id)
    if not project or project.client_id not in ids:
        raise HTTPException(status_code=404, detail="Project not found")
    feedback = ClientFeedback(
        project_id=project.id,
        client_id=project.client_id,
        author_user_id=user.id,
        rating=payload.rating,
        body=payload.body,
    )
    db.add(feedback)
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="Feedback was already submitted for this project"
        ) from exc
    _audit(db, request, user, "client_portal.feedback.create", "client_feedback", feedback.id)
    db.commit()
    db.refresh(feedback)
    return feedback


@router.get("/portal/delivery-approvals", response_model=list[DeliveryApprovalRead])
def portal_delivery_approvals(
    user: User = Depends(require_permission("client_portal.read")),
    db: Session = Depends(get_db),
):
    _require_client_role(user)
    ids = _client_ids(db, user)
    if not ids:
        return []
    return db.scalars(
        select(DeliveryApproval)
        .where(DeliveryApproval.client_id.in_(ids))
        .order_by(DeliveryApproval.created_at.desc())
    ).all()


@router.post(
    "/portal/delivery-approvals/{approval_id}/decision", response_model=DeliveryApprovalRead
)
def portal_delivery_decision(
    approval_id: int,
    payload: DeliveryApprovalDecision,
    request: Request,
    user: User = Depends(require_permission("client_portal.update")),
    db: Session = Depends(get_db),
    _csrf=Depends(require_csrf),
):
    _require_client_role(user)
    approval = db.get(DeliveryApproval, approval_id)
    if not approval or approval.client_id not in _client_ids(db, user):
        raise HTTPException(status_code=404, detail="Delivery approval not found")
    if approval.decision != "pending":
        raise HTTPException(status_code=409, detail="This delivery approval already has a decision")
    approval.decision = payload.decision
    approval.decision_message = payload.message
    approval.decided_by = user.id
    approval.decided_at = datetime.now(UTC)
    _audit(
        db,
        request,
        user,
        "client_portal.delivery.decision",
        "delivery_approval",
        approval.id,
        {"decision": payload.decision},
    )
    project_manager_id = db.scalar(
        select(Project.manager_user_id).where(Project.id == approval.project_id)
    )
    if project_manager_id and project_manager_id != user.id:
        db.add(
            Notification(
                user_id=project_manager_id,
                title="Client delivery decision",
                body=f"The client {payload.decision.replace('_', ' ')} the delivery.",
                link=f"/os/projects?project={approval.project_id}",
            )
        )
    db.commit()
    db.refresh(approval)
    return approval
