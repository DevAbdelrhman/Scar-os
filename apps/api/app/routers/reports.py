import csv
from datetime import UTC, datetime, timedelta
from io import StringIO

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from sqlalchemy import and_, case, func, or_, select
from sqlalchemy.orm import Session

from app.audit import record_audit
from app.db import get_db
from app.dependencies import require_permission
from app.models import (
    Department,
    Employee,
    Invoice,
    Lead,
    Milestone,
    Payment,
    Project,
    Role,
    Task,
    User,
    user_roles,
)

router = APIRouter(prefix="/reports", tags=["reports"])


def _count(db: Session, model, *conditions) -> int:
    statement = select(func.count(model.id))
    if conditions:
        statement = statement.where(*conditions)
    return int(db.scalar(statement) or 0)


@router.get("/operations")
def operations_report(
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("reports.read")),
) -> dict[str, int]:
    roles = {role.key for role in actor.roles}
    if roles.intersection({"CEO", "ADMIN", "FINANCE_MANAGER"}):
        return {
            "active_projects": _count(db, Project, Project.status == "active"),
            "open_tasks": _count(db, Task, Task.status.in_(["todo", "in_progress", "blocked"])),
            "open_leads": _count(
                db, Lead, Lead.status.in_(["new", "contacted", "qualified", "proposal"])
            ),
        }
    if "DEPARTMENT_LEAD" in roles:
        department_ids = list(
            db.scalars(
                select(Employee.department_id).where(
                    Employee.user_id == actor.id,
                    Employee.is_active.is_(True),
                    Employee.department_id.is_not(None),
                )
            ).all()
        )
        team_user_ids = list(
            db.scalars(
                select(Employee.user_id).where(
                    Employee.department_id.in_(department_ids), Employee.is_active.is_(True)
                )
            ).all()
        )
        if actor.id not in team_user_ids:
            team_user_ids.append(actor.id)
        project_scope = or_(
            Project.manager_user_id == actor.id,
            Project.department_id.in_(department_ids) if department_ids else False,
        )
        project_ids = select(Project.id).where(project_scope)
        task_scope = or_(
            Task.project_id.in_(project_ids),
            and_(
                Task.project_id.is_(None),
                or_(Task.assigned_to.in_(team_user_ids), Task.created_by.in_(team_user_ids)),
            ),
        )
        return {
            "active_projects": _count(db, Project, Project.status == "active", project_scope),
            "open_tasks": _count(
                db,
                Task,
                Task.status.in_(["todo", "in_progress", "blocked"]),
                task_scope,
            ),
            "open_leads": _count(
                db,
                Lead,
                Lead.status.in_(["new", "contacted", "qualified", "proposal"]),
                or_(Lead.assigned_to == actor.id, Lead.assigned_to.is_(None)),
            ),
        }
    return {
        "my_active_projects": _count(db, Project, Project.manager_user_id == actor.id),
        "my_open_tasks": _count(
            db,
            Task,
            Task.assigned_to == actor.id,
            Task.status.in_(["todo", "in_progress", "blocked"]),
        ),
    }


@router.get("/progress")
def progress_report(
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("reports.read")),
) -> dict:
    roles = {role.key for role in actor.roles}
    is_company_admin = bool(roles.intersection({"CEO", "ADMIN"}))

    project_query = select(Project).where(Project.status != "cancelled")
    department_query = (
        select(Department)
        if is_company_admin
        else select(Department).where(Department.id == -1)
    )

    if not is_company_admin:
        department_ids = list(
            db.scalars(
                select(Employee.department_id).where(
                    Employee.user_id == actor.id,
                    Employee.is_active.is_(True),
                    Employee.department_id.is_not(None),
                )
            ).all()
        )
        if "DEPARTMENT_LEAD" in roles and department_ids:
            project_scope = or_(
                Project.department_id.in_(department_ids),
                Project.manager_user_id == actor.id,
            )
            project_query = project_query.where(project_scope)
            department_query = select(Department).where(Department.id.in_(department_ids))
        else:
            project_query = project_query.where(Project.manager_user_id == actor.id)

    project_statement = project_query.order_by(
        Project.due_date.asc().nulls_last(), Project.name
    )
    projects = db.scalars(project_statement).all()
    project_rows = []
    for project in projects:
        task_statement = (
            select(Task.status, func.count(Task.id))
            .where(Task.project_id == project.id)
            .group_by(Task.status)
        )
        task_rows = db.execute(task_statement).all()
        task_counts = {row.status: int(row.count) for row in task_rows}
        total_tasks = sum(task_counts.values())
        completed_tasks = task_counts.get("done", 0)
        milestone_rows = db.execute(
            select(Milestone.status, func.count(Milestone.id))
            .where(Milestone.project_id == project.id)
            .group_by(Milestone.status)
        ).all()
        milestone_counts = {row.status: int(row.count) for row in milestone_rows}
        project_rows.append(
            {
                "id": project.id,
                "name": project.name,
                "status": project.status,
                "due_date": project.due_date.isoformat() if project.due_date else None,
                "total_tasks": total_tasks,
                "completed_tasks": completed_tasks,
                "completion_percent": (
                    round(completed_tasks * 100 / total_tasks) if total_tasks else 0
                ),
                "milestones_completed": milestone_counts.get("completed", 0),
                "milestones_total": sum(milestone_counts.values()),
            }
        )

    departments = db.scalars(department_query.order_by(Department.name)).all()
    department_rows = []
    for department in departments:
        department_project_ids = select(Project.id).where(Project.department_id == department.id)
        active_projects = _count(
            db,
            Project,
            Project.department_id == department.id,
            Project.status == "active",
        )
        open_tasks = int(
            db.scalar(
                select(func.count(Task.id)).where(
                    Task.project_id.in_(department_project_ids),
                    Task.status.in_(("todo", "in_progress", "blocked")),
                )
            )
            or 0
        )
        department_rows.append(
            {
                "id": department.id,
                "name": department.name,
                "active_projects": active_projects,
                "open_tasks": open_tasks,
            }
        )

    return {"projects": project_rows, "departments": department_rows}


@router.get("/workload")
def workload_report(
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("reports.read")),
) -> dict:
    roles = {role.key for role in actor.roles}
    if not roles.intersection({"CEO", "ADMIN", "DEPARTMENT_LEAD", "EMPLOYEE"}):
        raise HTTPException(status_code=403, detail="Team workload access required")

    is_company_admin = bool(roles.intersection({"CEO", "ADMIN"}))
    department_ids: list[int] = []
    scope = "company" if is_company_admin else "personal"
    member_query = (
        select(User.id, User.full_name, Employee.job_title, Department.name)
        .select_from(User)
        .outerjoin(Employee, Employee.user_id == User.id)
        .outerjoin(Department, Department.id == Employee.department_id)
        .where(User.is_active.is_(True))
    )

    if is_company_admin:
        internal_users = select(user_roles.c.user_id).join(
            Role, Role.id == user_roles.c.role_id
        ).where(Role.key.in_({"CEO", "ADMIN", "FINANCE_MANAGER", "DEPARTMENT_LEAD", "EMPLOYEE"}))
        member_query = member_query.where(
            User.id.in_(internal_users), or_(Employee.id.is_(None), Employee.is_active.is_(True))
        )
    elif "DEPARTMENT_LEAD" in roles:
        department_ids = list(
            db.scalars(
                select(Employee.department_id).where(
                    Employee.user_id == actor.id,
                    Employee.is_active.is_(True),
                    Employee.department_id.is_not(None),
                )
            ).all()
        )
        if department_ids:
            scope = "department"
            member_query = member_query.where(
                Employee.is_active.is_(True), Employee.department_id.in_(department_ids)
            )
        else:
            member_query = member_query.where(User.id == actor.id)
    else:
        member_query = member_query.where(User.id == actor.id)

    member_rows = db.execute(member_query.order_by(Department.name, User.full_name)).all()
    member_ids = [int(row.id) for row in member_rows]
    now = datetime.now(UTC)
    cutoff = now - timedelta(days=30)
    open_statuses = ("todo", "in_progress", "blocked")
    stats_by_user: dict[int, dict[str, int]] = {}

    if member_ids:
        task_stats = select(
            Task.assigned_to.label("user_id"),
            func.coalesce(
                func.sum(case((Task.status.in_(open_statuses), 1), else_=0)), 0
            ).label("open_tasks"),
            func.coalesce(func.sum(case((Task.status == "blocked", 1), else_=0)), 0).label(
                "blocked_tasks"
            ),
            func.coalesce(
                func.sum(
                    case(
                        (and_(Task.status.in_(open_statuses), Task.due_at < now), 1),
                        else_=0,
                    )
                ),
                0,
            ).label("overdue_tasks"),
            func.coalesce(
                func.sum(
                    case(
                        (
                            and_(Task.status == "done", Task.completed_at >= cutoff),
                            1,
                        ),
                        else_=0,
                    )
                ),
                0,
            ).label("completed_last_30_days"),
        ).where(Task.assigned_to.in_(member_ids))
        if scope == "department":
            department_task_scope = or_(
                Task.project_id.is_(None),
                Task.project_id.in_(
                    select(Project.id).where(Project.department_id.in_(department_ids))
                ),
            )
            task_stats = task_stats.where(department_task_scope)
        for row in db.execute(task_stats.group_by(Task.assigned_to)):
            stats_by_user[int(row.user_id)] = {
                "open_tasks": int(row.open_tasks),
                "blocked_tasks": int(row.blocked_tasks),
                "overdue_tasks": int(row.overdue_tasks),
                "completed_last_30_days": int(row.completed_last_30_days),
            }

    members = []
    for row in member_rows:
        counts = stats_by_user.get(
            int(row.id),
            {
                "open_tasks": 0,
                "blocked_tasks": 0,
                "overdue_tasks": 0,
                "completed_last_30_days": 0,
            },
        )
        members.append(
            {
                "user_id": int(row.id),
                "full_name": row.full_name,
                "job_title": row.job_title,
                "department": row.name,
                **counts,
            }
        )

    unassigned_open_tasks = 0
    if is_company_admin or (scope == "department" and department_ids):
        unassigned_query = select(func.count(Task.id)).where(
            Task.assigned_to.is_(None), Task.status.in_(open_statuses)
        )
        if scope == "department":
            unassigned_query = unassigned_query.where(
                Task.project_id.in_(
                    select(Project.id).where(Project.department_id.in_(department_ids))
                )
            )
        unassigned_open_tasks = int(db.scalar(unassigned_query) or 0)

    metrics = ("open_tasks", "blocked_tasks", "overdue_tasks", "completed_last_30_days")
    totals = {key: sum(member[key] for member in members) for key in metrics}
    totals["unassigned_open_tasks"] = unassigned_open_tasks
    return {"scope": scope, "period_days": 30, "totals": totals, "members": members}


@router.get("/finance.csv")
def finance_export(
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("reports.export")),
):
    if not any(role.key in {"CEO", "ADMIN", "FINANCE_MANAGER"} for role in actor.roles):
        raise HTTPException(status_code=403, detail="Finance report access required")
    rows = db.execute(
        select(
            Invoice.number,
            Invoice.status,
            Invoice.currency,
            Invoice.total_minor,
            Invoice.due_at,
            func.coalesce(func.sum(Payment.amount_minor).filter(Payment.status == "paid"), 0).label(
                "paid_minor"
            ),
        )
        .outerjoin(Payment, Payment.invoice_id == Invoice.id)
        .group_by(Invoice.id)
        .order_by(Invoice.created_at.desc())
    ).all()
    output = StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "invoice_number",
            "status",
            "currency",
            "total_minor",
            "paid_minor",
            "outstanding_minor",
            "due_date",
        ]
    )
    for row in rows:
        paid = int(row.paid_minor or 0)
        writer.writerow(
            [
                row.number,
                row.status,
                row.currency,
                row.total_minor,
                paid,
                max(0, row.total_minor - paid),
                row.due_at or "",
            ]
        )
    record_audit(
        db,
        request,
        action="reports.finance.export",
        resource_type="report",
        resource_id="finance.csv",
        actor=actor,
        details={"row_count": len(rows)},
    )
    db.commit()
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": "attachment; filename=scar-os-finance.csv"},
    )
