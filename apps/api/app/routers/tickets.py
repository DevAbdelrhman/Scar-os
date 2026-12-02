from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.audit import record_audit
from app.db import get_db
from app.dependencies import require_csrf, require_permission
from app.models import (
    Employee,
    Notification,
    Project,
    SupportTicket,
    User,
    user_client_access,
)
from app.schemas import TicketRead, TicketUpdate

router = APIRouter(prefix="/tickets", tags=["support tickets"])


def _ticket_scope(statement, db: Session, actor: User):
    roles = {role.key for role in actor.roles}
    if roles.intersection({"CEO", "ADMIN"}):
        return statement
    if "DEPARTMENT_LEAD" in roles:
        department_ids = select(Employee.department_id).where(
            Employee.user_id == actor.id,
            Employee.is_active.is_(True),
            Employee.department_id.is_not(None),
        )
        team_user_ids = select(Employee.user_id).where(
            Employee.department_id.in_(department_ids), Employee.is_active.is_(True)
        )
        related_clients = select(Project.client_id).where(
            Project.client_id.is_not(None),
            or_(
                Project.manager_user_id == actor.id,
                Project.department_id.in_(department_ids),
            ),
        )
        return statement.where(
            or_(
                SupportTicket.client_id.in_(related_clients),
                SupportTicket.opened_by.in_(team_user_ids),
                SupportTicket.assigned_to.in_(team_user_ids),
                SupportTicket.opened_by == actor.id,
                SupportTicket.assigned_to == actor.id,
            )
        )
    return statement.where(
        or_(SupportTicket.opened_by == actor.id, SupportTicket.assigned_to == actor.id)
    )


@router.get("", response_model=list[TicketRead])
def list_tickets(
    status: str | None = None,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("tickets.read")),
):
    statement = select(SupportTicket).order_by(SupportTicket.created_at.desc())
    if status:
        statement = statement.where(SupportTicket.status == status)
    return db.scalars(_ticket_scope(statement, db, actor).limit(limit).offset(offset)).all()


@router.patch("/{ticket_id}", response_model=TicketRead)
def update_ticket(
    ticket_id: int,
    payload: TicketUpdate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("tickets.update")),
    _csrf=Depends(require_csrf),
):
    ticket = db.get(SupportTicket, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Support ticket not found")
    visible_ticket = _ticket_scope(
        select(SupportTicket.id).where(SupportTicket.id == ticket.id), db, actor
    )
    if db.scalar(visible_ticket) is None:
        raise HTTPException(status_code=404, detail="Support ticket not found")
    changes = payload.model_dump(exclude_unset=True)
    if "assigned_to" in changes and changes["assigned_to"] is not None:
        assignee = db.get(User, changes["assigned_to"])
        if not assignee or not assignee.is_active:
            raise HTTPException(status_code=404, detail="Active assignee not found")
        if "DEPARTMENT_LEAD" in {role.key for role in actor.roles}:
            department_ids = db.scalars(
                select(Employee.department_id).where(
                    Employee.user_id == actor.id,
                    Employee.is_active.is_(True),
                    Employee.department_id.is_not(None),
                )
            ).all()
            if not db.scalar(
                select(Employee.id).where(
                    Employee.user_id == assignee.id,
                    Employee.is_active.is_(True),
                    Employee.department_id.in_(department_ids),
                )
            ):
                raise HTTPException(status_code=403, detail="Assignee is outside your department")
    old_status = ticket.status
    for field, value in changes.items():
        setattr(ticket, field, value)
    if ticket.status in {"resolved", "closed"} and old_status != ticket.status:
        client_users = db.scalars(
            select(User)
            .join(user_client_access, user_client_access.c.user_id == User.id)
            .where(
                user_client_access.c.client_id == ticket.client_id,
                User.is_active.is_(True),
            )
        ).all()
        for client_user in client_users:
            db.add(
                Notification(
                    user_id=client_user.id,
                    title="Support ticket updated",
                    body=f"Your ticket ‘{ticket.subject}’ is {ticket.status.replace('_', ' ')}.",
                    link="/portal/support",
                )
            )
    record_audit(
        db,
        request,
        action="tickets.update",
        resource_type="support_ticket",
        resource_id=ticket.id,
        actor=actor,
        details={"changed_fields": sorted(changes)},
    )
    db.commit()
    db.refresh(ticket)
    return ticket
