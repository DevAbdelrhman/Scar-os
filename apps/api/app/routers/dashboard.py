from fastapi import APIRouter, Depends
from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session

from app.db import get_db
from app.dependencies import require_permission
from app.models import Client, Employee, Expense, Invoice, Lead, Payment, Project, Task, User

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


def _count(db: Session, model, *conditions) -> int:
    statement = select(func.count(model.id))
    if conditions:
        statement = statement.where(*conditions)
    return int(db.scalar(statement) or 0)


@router.get("/summary")
def summary(
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("reports.read")),
) -> dict[str, int]:
    roles = {role.key for role in actor.roles}
    is_company_admin = bool(roles.intersection({"CEO", "ADMIN"}))
    is_finance = bool(roles.intersection({"CEO", "ADMIN", "FINANCE_MANAGER"}))
    is_department_lead = "DEPARTMENT_LEAD" in roles

    if is_company_admin:
        project_filter = True
        task_filter = True
    else:
        department_ids = list(
            db.scalars(
                select(Employee.department_id).where(
                    Employee.user_id == actor.id,
                    Employee.is_active.is_(True),
                    Employee.department_id.is_not(None),
                )
            ).all()
        )
        assigned_projects = select(Task.project_id).where(
            Task.project_id.is_not(None),
            or_(Task.assigned_to == actor.id, Task.created_by == actor.id),
        )
        conditions = [
            Project.manager_user_id == actor.id,
            Project.id.in_(assigned_projects),
        ]
        if is_department_lead and department_ids:
            conditions.append(Project.department_id.in_(department_ids))
        project_filter = or_(*conditions)
        if is_department_lead:
            team_user_ids = list(
                db.scalars(
                    select(Employee.user_id).where(
                        Employee.department_id.in_(department_ids), Employee.is_active.is_(True)
                    )
                ).all()
            ) if department_ids else []
            if actor.id not in team_user_ids:
                team_user_ids.append(actor.id)
            department_projects = select(Project.id).where(
                Project.department_id.in_(department_ids) if department_ids else False
            )
            managed_projects = select(Project.id).where(Project.manager_user_id == actor.id)
            task_filter = or_(
                Task.project_id.in_(department_projects),
                Task.project_id.in_(managed_projects),
                Task.assigned_to == actor.id,
                Task.created_by == actor.id,
                and_(
                    Task.project_id.is_(None),
                    or_(Task.assigned_to.in_(team_user_ids), Task.created_by.in_(team_user_ids)),
                ),
            )
        else:
            task_filter = or_(Task.assigned_to == actor.id, Task.created_by == actor.id)

    active_projects = _count(db, Project, Project.status == "active", project_filter)
    open_tasks = _count(
        db,
        Task,
        Task.status.in_(["todo", "in_progress", "blocked"]),
        task_filter,
    )
    if is_company_admin or "FINANCE_MANAGER" in roles:
        open_leads = _count(
            db, Lead, Lead.status.in_(["new", "contacted", "qualified", "proposal"])
        )
        active_clients = _count(db, Client, Client.status == "active")
        active_members = _count(db, User, User.is_active.is_(True))
    elif is_department_lead:
        open_leads = _count(
            db,
            Lead,
            Lead.status.in_(["new", "contacted", "qualified", "proposal"]),
            Lead.assigned_to == actor.id,
        )
        active_clients = int(
            db.scalar(
                select(func.count(func.distinct(Project.client_id))).where(
                    Project.status == "active", project_filter, Project.client_id.is_not(None)
                )
            )
            or 0
        )
        active_members_statement = (
            select(func.count(Employee.id))
            .join(User, Employee.user_id == User.id)
            .where(
                Employee.is_active.is_(True),
                User.is_active.is_(True),
                Employee.department_id.in_(department_ids)
                if department_ids
                else Employee.user_id == actor.id,
            )
        )
        active_members = int(db.scalar(active_members_statement) or 0)
    else:
        open_leads = _count(
            db,
            Lead,
            Lead.assigned_to == actor.id,
            Lead.status.in_(["new", "contacted", "qualified", "proposal"]),
        )
        active_clients = int(
            db.scalar(
                select(func.count(func.distinct(Project.client_id))).where(
                    project_filter, Project.client_id.is_not(None)
                )
            )
            or 0
        )
        active_members = 1

    paid_total = 0
    expenses_total = 0
    outstanding = 0
    if is_finance:
        paid_total = int(
            db.scalar(
                select(func.coalesce(func.sum(Payment.amount_minor), 0)).where(
                    Payment.status == "paid"
                )
            )
            or 0
        )
        expenses_total = int(
            db.scalar(select(func.coalesce(func.sum(Expense.amount_minor), 0))) or 0
        )
        paid_by_invoice = (
            select(
                Payment.invoice_id.label("invoice_id"),
                func.sum(Payment.amount_minor).label("paid_minor"),
            )
            .where(Payment.status == "paid")
            .group_by(Payment.invoice_id)
            .subquery()
        )
        outstanding = int(
            db.scalar(
                select(
                    func.coalesce(
                        func.sum(
                            Invoice.total_minor - func.coalesce(paid_by_invoice.c.paid_minor, 0)
                        ),
                        0,
                    )
                )
                .outerjoin(paid_by_invoice, paid_by_invoice.c.invoice_id == Invoice.id)
                .where(Invoice.status.in_(["sent", "partially_paid", "overdue"]))
            )
            or 0
        )
    return {
        "active_clients": active_clients,
        "active_projects": active_projects,
        "pending_tasks": open_tasks,
        "open_leads": open_leads,
        "active_team_members": active_members,
        "paid_revenue_minor": paid_total,
        "expenses_minor": expenses_total,
        "outstanding_invoices_minor": max(0, outstanding),
    }
