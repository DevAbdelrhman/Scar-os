from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import and_, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.audit import record_audit
from app.db import get_db
from app.dependencies import get_permission_keys, require_csrf, require_permission
from app.models import (
    Client,
    DeliveryApproval,
    Department,
    Employee,
    Invoice,
    Lead,
    Milestone,
    Notification,
    Project,
    ProjectComment,
    Role,
    Service,
    Task,
    TaskComment,
    User,
    UserSession,
    user_client_access,
    user_roles,
)
from app.schemas import (
    ClientCreate,
    ClientRead,
    ClientUpdate,
    DeliveryApprovalCreate,
    DeliveryApprovalRead,
    DepartmentCreate,
    DepartmentRead,
    DepartmentUpdate,
    EmployeeCreate,
    EmployeeRead,
    InvoiceCreate,
    InvoiceRead,
    InvoiceUpdate,
    LeadCreate,
    LeadRead,
    LeadUpdate,
    MilestoneCreate,
    MilestoneRead,
    MilestoneUpdate,
    PasswordReset,
    ProjectCommentCreate,
    ProjectCommentRead,
    ProjectCreate,
    ProjectRead,
    ProjectUpdate,
    RoleRead,
    ServiceCreate,
    ServiceRead,
    ServiceUpdate,
    TaskCommentCreate,
    TaskCommentRead,
    TaskCreate,
    TaskRead,
    TaskUpdate,
    UserCreate,
    UserDepartmentUpdate,
    UserRead,
    UserRolesUpdate,
    UserStatusUpdate,
)
from app.security import hash_password

router = APIRouter(tags=["operations"])


def _has_any_role(user: User, role_keys: set[str]) -> bool:
    return any(role.key in role_keys for role in user.roles)


def _department_ids_for_user(db: Session, user: User) -> list[int]:
    return list(
        db.scalars(
            select(Employee.department_id).where(
                Employee.user_id == user.id,
                Employee.is_active.is_(True),
                Employee.department_id.is_not(None),
            )
        ).all()
    )


def _is_department_lead_for_project(db: Session, user: User, project: Project) -> bool:
    return (
        _has_any_role(user, {"DEPARTMENT_LEAD"})
        and project.department_id in _department_ids_for_user(db, user)
    )


def _can_manage_project(db: Session, user: User, project: Project) -> bool:
    return (
        _has_any_role(user, {"CEO", "ADMIN"})
        or project.manager_user_id == user.id
        or _is_department_lead_for_project(db, user, project)
    )


def _can_read_project(db: Session, user: User, project: Project) -> bool:
    if _has_any_role(user, {"CEO", "ADMIN"}):
        return True
    if project.manager_user_id == user.id or _is_department_lead_for_project(db, user, project):
        return True
    return bool(
        db.scalar(
            select(func.count(Task.id)).where(
                Task.project_id == project.id,
                or_(Task.assigned_to == user.id, Task.created_by == user.id),
            )
        )
    )


def _project_query_for(db: Session, user: User):
    if _has_any_role(user, {"CEO", "ADMIN"}):
        return select(Project)
    assigned_project_ids = select(Task.project_id).where(
        Task.project_id.is_not(None),
        or_(Task.assigned_to == user.id, Task.created_by == user.id),
    )
    project_scopes = [
        Project.manager_user_id == user.id,
        Project.id.in_(assigned_project_ids),
    ]
    if _has_any_role(user, {"DEPARTMENT_LEAD"}):
        department_ids = _department_ids_for_user(db, user)
        if department_ids:
            project_scopes.append(Project.department_id.in_(department_ids))
    return select(Project).where(
        or_(*project_scopes)
    )


def _validate_project_references(db: Session, payload: dict) -> None:
    for field, model, label in (
        ("client_id", Client, "Client"),
        ("department_id", Department, "Department"),
        ("manager_user_id", User, "Manager"),
    ):
        object_id = payload.get(field)
        if object_id is not None and db.get(model, object_id) is None:
            raise HTTPException(status_code=404, detail=f"{label} not found")


def _validate_project_department_scope(db: Session, user: User, department_id: int | None) -> None:
    if (
        _has_any_role(user, {"DEPARTMENT_LEAD"})
        and department_id is not None
        and department_id not in _department_ids_for_user(db, user)
    ):
        raise HTTPException(status_code=403, detail="Project must belong to your department")


def _validate_task_references(db: Session, payload: dict, task_id: int | None = None) -> None:
    for field, model, label in (
        ("project_id", Project, "Project"),
        ("milestone_id", None, "Milestone"),
        ("assigned_to", User, "Assignee"),
        ("parent_task_id", Task, "Parent task"),
        ("depends_on_task_id", Task, "Dependency task"),
    ):
        object_id = payload.get(field)
        if object_id is None:
            continue
        if field == "milestone_id":
            from app.models import Milestone

            exists = db.get(Milestone, object_id)
        else:
            exists = db.get(model, object_id)
        if exists is None:
            raise HTTPException(status_code=404, detail=f"{label} not found")
        if field == "depends_on_task_id" and object_id == task_id:
            raise HTTPException(status_code=422, detail="A task cannot depend on itself")
    existing_task = db.get(Task, task_id) if task_id is not None else None
    target_project_id = payload.get(
        "project_id", existing_task.project_id if existing_task else None
    )
    target_milestone_id = payload.get(
        "milestone_id", existing_task.milestone_id if existing_task else None
    )
    if target_milestone_id:
        milestone = db.get(Milestone, target_milestone_id)
        if target_project_id is None or milestone.project_id != target_project_id:
            raise HTTPException(status_code=422, detail="Milestone must belong to the task project")
    parent_id = payload.get(
        "parent_task_id", existing_task.parent_task_id if existing_task else None
    )
    if parent_id:
        parent = db.get(Task, parent_id)
        if parent.project_id != target_project_id:
            raise HTTPException(
                status_code=422, detail="Subtask must belong to the parent task project"
            )
        seen: set[int] = set()
        current = parent
        while current:
            if current.id == task_id or current.id in seen:
                raise HTTPException(status_code=422, detail="Task hierarchy cannot form a cycle")
            seen.add(current.id)
            current = db.get(Task, current.parent_task_id) if current.parent_task_id else None
    dependency_id = payload.get(
        "depends_on_task_id", existing_task.depends_on_task_id if existing_task else None
    )
    if dependency_id:
        dependency = db.get(Task, dependency_id)
        if target_project_id is not None and dependency.project_id != target_project_id:
            raise HTTPException(
                status_code=422, detail="Dependency must belong to the task project"
            )
        seen: set[int] = set()
        current = dependency
        while current and current.depends_on_task_id:
            next_id = current.depends_on_task_id
            if current.id in seen or next_id == task_id or next_id in seen:
                raise HTTPException(status_code=422, detail="Task dependencies cannot form a cycle")
            seen.add(current.id)
            current = db.get(Task, next_id)


def _apply_update(instance, payload: dict) -> None:
    for field, value in payload.items():
        setattr(instance, field, value)


def _commit(db: Session, error_message: str) -> None:
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail=error_message) from exc


def _add_audit(
    db: Session,
    request: Request,
    actor: User,
    action: str,
    entity: str,
    entity_id: int,
    changed: list[str] | None = None,
) -> None:
    record_audit(
        db,
        request,
        action=action,
        resource_type=entity,
        resource_id=entity_id,
        actor=actor,
        details={"changed_fields": changed or []},
    )


def _user_read(db: Session, user: User) -> UserRead:
    employee = db.scalar(select(Employee).where(Employee.user_id == user.id))
    department = (
        db.get(Department, employee.department_id)
        if employee and employee.department_id
        else None
    )
    return UserRead(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        is_active=user.is_active,
        profile_photo_url="/api/v1/auth/profile/photo" if user.profile_photo_key else None,
        department_id=employee.department_id if employee else None,
        department_name=department.name if department else None,
        roles=sorted(role.key for role in user.roles),
        permissions=get_permission_keys(db, user.id),
    )


@router.get("/users", response_model=list[UserRead])
def list_users(
    q: str | None = None,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _actor: User = Depends(require_permission("users.read")),
):
    statement = (
        select(User)
        .where(User.is_active.is_(True))
        .order_by(User.full_name)
        .limit(limit)
        .offset(offset)
    )
    if q:
        term = f"%{q.strip()}%"
        statement = statement.where(or_(User.full_name.ilike(term), User.email.ilike(term)))
    return [_user_read(db, user) for user in db.scalars(statement).all()]


@router.get("/roles", response_model=list[RoleRead])
def list_roles(
    db: Session = Depends(get_db),
    _actor: User = Depends(require_permission("roles.read")),
):
    return db.scalars(select(Role).order_by(Role.label)).all()


@router.post("/users", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: UserCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("users.create")),
    _csrf=Depends(require_csrf),
):
    if not _has_any_role(actor, {"CEO"}):
        raise HTTPException(status_code=403, detail="Only a CEO can assign account roles")
    if "users.manage_roles" not in get_permission_keys(db, actor.id):
        raise HTTPException(status_code=403, detail="Role assignment permission required")
    role_keys = list(dict.fromkeys(payload.roles))
    roles = db.scalars(select(Role).where(Role.key.in_(role_keys))).all()
    if len(roles) != len(role_keys):
        raise HTTPException(status_code=422, detail="One or more roles do not exist")
    if "CEO" in role_keys and not _has_any_role(actor, {"CEO"}):
        raise HTTPException(status_code=403, detail="Only a CEO can assign the CEO role")
    user = User(
        email=str(payload.email).lower(),
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        roles=roles,
    )
    db.add(user)
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="An account with this email already exists"
        ) from exc
    _add_audit(db, request, actor, "users.create", "user", user.id, ["email", "full_name", "roles"])
    _commit(db, "Could not create user")
    db.refresh(user)
    return _user_read(db, user)


@router.patch("/users/{user_id}/status", response_model=UserRead)
def update_user_status(
    user_id: int,
    payload: UserStatusUpdate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("users.update")),
    _csrf=Depends(require_csrf),
):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if actor.id == user.id and not payload.is_active:
        raise HTTPException(status_code=409, detail="You cannot deactivate your own account")
    if not payload.is_active and _has_any_role(user, {"CEO"}):
        active_ceos = (
            db.scalar(
                select(func.count(User.id))
                .join(user_roles, user_roles.c.user_id == User.id)
                .join(Role, Role.id == user_roles.c.role_id)
                .where(User.is_active.is_(True), Role.key == "CEO")
            )
            or 0
        )
        if active_ceos <= 1:
            raise HTTPException(status_code=409, detail="At least one active CEO must remain")
    user.is_active = payload.is_active
    _add_audit(db, request, actor, "users.status.update", "user", user.id, ["is_active"])
    _commit(db, "Could not update user")
    return _user_read(db, user)


@router.delete("/users/{user_id}", status_code=204)
def delete_user_account(
    user_id: int,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("users.manage_roles")),
    _csrf=Depends(require_csrf),
):
    if not _has_any_role(actor, {"CEO"}):
        raise HTTPException(status_code=403, detail="Only a CEO can delete accounts")
    if actor.id == user_id:
        raise HTTPException(status_code=409, detail="You cannot delete your own account")

    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    was_active = user.is_active
    if was_active and _has_any_role(user, {"CEO"}):
        active_ceos = int(
            db.scalar(
                select(func.count(User.id))
                .join(user_roles, user_roles.c.user_id == User.id)
                .join(Role, Role.id == user_roles.c.role_id)
                .where(User.is_active.is_(True), Role.key == "CEO")
            )
            or 0
        )
        if active_ceos <= 1:
            raise HTTPException(status_code=409, detail="At least one active CEO must remain")

    user.is_active = False
    db.execute(
        UserSession.__table__.update()
        .where(UserSession.user_id == user.id, UserSession.revoked_at.is_(None))
        .values(revoked_at=datetime.now(UTC))
    )
    if was_active:
        _add_audit(
            db,
            request,
            actor,
            "users.delete",
            "user",
            user.id,
            ["is_active", "sessions_revoked"],
        )
    db.commit()
    return None


@router.put("/users/{user_id}/roles", response_model=UserRead)
def update_user_roles(
    user_id: int,
    payload: UserRolesUpdate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("users.manage_roles")),
    _csrf=Depends(require_csrf),
):
    if not _has_any_role(actor, {"CEO"}):
        raise HTTPException(status_code=403, detail="Only a CEO can change account roles")
    if actor.id == user_id:
        raise HTTPException(status_code=409, detail="You cannot change your own role assignments")
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    role_keys = list(dict.fromkeys(payload.roles))
    roles = db.scalars(select(Role).where(Role.key.in_(role_keys))).all()
    if len(roles) != len(role_keys):
        raise HTTPException(status_code=422, detail="One or more roles do not exist")
    if "CEO" in role_keys and not _has_any_role(actor, {"CEO"}):
        raise HTTPException(status_code=403, detail="Only a CEO can assign the CEO role")
    if (
        _has_any_role(user, {"CEO"})
        and "CEO" not in role_keys
        and not _has_any_role(actor, {"CEO"})
    ):
        raise HTTPException(status_code=403, detail="Only a CEO can remove the CEO role")
    user.roles = roles
    _add_audit(db, request, actor, "users.roles.update", "user", user.id, ["roles"])
    _commit(db, "Could not update user roles")
    return _user_read(db, user)


@router.post("/users/{user_id}/password-reset", status_code=204)
def reset_user_password(
    user_id: int,
    payload: PasswordReset,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("users.manage_roles")),
    _csrf=Depends(require_csrf),
):
    if not _has_any_role(actor, {"CEO"}):
        raise HTTPException(status_code=403, detail="Only a CEO can reset account passwords")
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.password_hash = hash_password(payload.new_password)
    db.execute(
        UserSession.__table__.update()
        .where(UserSession.user_id == user.id, UserSession.revoked_at.is_(None))
        .values(revoked_at=datetime.now(UTC))
    )
    _add_audit(db, request, actor, "users.password.reset", "user", user.id, ["password"])
    db.commit()
    return None


@router.patch("/users/{user_id}/department", response_model=UserRead)
def update_user_department(
    user_id: int,
    payload: UserDepartmentUpdate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("users.manage_roles")),
    _csrf=Depends(require_csrf),
):
    if not _has_any_role(actor, {"CEO"}):
        raise HTTPException(status_code=403, detail="Only a CEO can assign departments")
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if payload.department_id is not None and not db.get(Department, payload.department_id):
        raise HTTPException(status_code=404, detail="Department not found")

    employee = db.scalar(select(Employee).where(Employee.user_id == user.id))
    if employee:
        employee.department_id = payload.department_id
    elif payload.department_id is not None:
        employee = Employee(
            user_id=user.id,
            department_id=payload.department_id,
            job_title="Team member",
        )
        db.add(employee)

    lead_role = db.scalar(select(Role).where(Role.key == "DEPARTMENT_LEAD"))
    if payload.make_department_lead:
        if not lead_role:
            raise HTTPException(status_code=409, detail="Department lead role is not configured")
        if lead_role not in user.roles:
            user.roles.append(lead_role)
    elif lead_role in user.roles:
        user.roles.remove(lead_role)

    _add_audit(
        db,
        request,
        actor,
        "users.department.update",
        "user",
        user.id,
        ["department_id", "department_lead"],
    )
    db.commit()
    db.refresh(user)
    return _user_read(db, user)


@router.get("/departments", response_model=list[DepartmentRead])
def list_departments(
    q: str | None = None,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _actor: User = Depends(require_permission("departments.read")),
):
    statement = select(Department).order_by(Department.name).limit(limit).offset(offset)
    if _has_any_role(_actor, {"DEPARTMENT_LEAD"}) and not _has_any_role(
        _actor, {"CEO", "ADMIN"}
    ):
        department_ids = _department_ids_for_user(db, _actor)
        statement = statement.where(Department.id.in_(department_ids))
    if q:
        statement = statement.where(Department.name.ilike(f"%{q.strip()}%"))
    return db.scalars(statement).all()


@router.post("/departments", response_model=DepartmentRead, status_code=201)
def create_department(
    payload: DepartmentCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("departments.create")),
    _csrf=Depends(require_csrf),
):
    department = Department(**payload.model_dump())
    db.add(department)
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Department name already exists") from exc
    _add_audit(
        db,
        request,
        actor,
        "departments.create",
        "department",
        department.id,
        list(payload.model_fields_set),
    )
    _commit(db, "Could not create department")
    db.refresh(department)
    return department


@router.patch("/departments/{department_id}", response_model=DepartmentRead)
def update_department(
    department_id: int,
    payload: DepartmentUpdate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("departments.update")),
    _csrf=Depends(require_csrf),
):
    department = db.get(Department, department_id)
    if not department:
        raise HTTPException(status_code=404, detail="Department not found")
    changes = payload.model_dump(exclude_unset=True)
    _apply_update(department, changes)
    _add_audit(db, request, actor, "departments.update", "department", department.id, list(changes))
    _commit(db, "Department name already exists")
    db.refresh(department)
    return department


@router.get("/employees", response_model=list[EmployeeRead])
def list_employees(
    department_id: int | None = None,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("employees.read")),
):
    statement = (
        select(Employee)
        .join(User, Employee.user_id == User.id)
        .where(User.is_active.is_(True))
        .order_by(Employee.id)
        .limit(limit)
        .offset(offset)
    )
    if department_id is not None:
        statement = statement.where(Employee.department_id == department_id)
    if _has_any_role(actor, {"DEPARTMENT_LEAD"}) and not _has_any_role(
        actor, {"CEO", "ADMIN"}
    ):
        department_ids = _department_ids_for_user(db, actor)
        if department_ids:
            statement = statement.where(Employee.department_id.in_(department_ids))
        else:
            statement = statement.where(Employee.user_id == actor.id)
    elif not _has_any_role(actor, {"CEO", "ADMIN"}):
        statement = statement.where(Employee.user_id == actor.id)
    return db.scalars(statement).all()


@router.post("/employees", response_model=EmployeeRead, status_code=201)
def create_employee(
    payload: EmployeeCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("employees.create")),
    _csrf=Depends(require_csrf),
):
    if not db.get(User, payload.user_id):
        raise HTTPException(status_code=404, detail="User not found")
    if payload.department_id and not db.get(Department, payload.department_id):
        raise HTTPException(status_code=404, detail="Department not found")
    employee = Employee(**payload.model_dump())
    db.add(employee)
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="Employee profile already exists for this user"
        ) from exc
    _add_audit(
        db,
        request,
        actor,
        "employees.create",
        "employee",
        employee.id,
        list(payload.model_fields_set),
    )
    _commit(db, "Could not create employee")
    db.refresh(employee)
    return employee


@router.get("/clients", response_model=list[ClientRead])
def list_clients(
    q: str | None = None,
    status_filter: str | None = Query(default=None, alias="status"),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _actor: User = Depends(require_permission("clients.read")),
):
    statement = select(Client).order_by(Client.created_at.desc()).limit(limit).offset(offset)
    if q:
        term = f"%{q.strip()}%"
        statement = statement.where(
            or_(Client.name.ilike(term), Client.company_name.ilike(term), Client.email.ilike(term))
        )
    if status_filter:
        statement = statement.where(Client.status == status_filter)
    if _has_any_role(_actor, {"DEPARTMENT_LEAD"}) and not _has_any_role(
        _actor, {"CEO", "ADMIN", "FINANCE_MANAGER"}
    ):
        department_ids = _department_ids_for_user(db, _actor)
        client_projects = select(Project.client_id).where(
            Project.client_id.is_not(None),
            or_(
                Project.manager_user_id == _actor.id,
                Project.department_id.in_(department_ids) if department_ids else False,
            ),
        )
        statement = statement.where(Client.id.in_(client_projects))
    return db.scalars(statement).all()


@router.post("/clients", response_model=ClientRead, status_code=201)
def create_client(
    payload: ClientCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("clients.create")),
    _csrf=Depends(require_csrf),
):
    client = Client(**payload.model_dump())
    db.add(client)
    db.flush()
    _add_audit(
        db, request, actor, "clients.create", "client", client.id, list(payload.model_fields_set)
    )
    db.commit()
    db.refresh(client)
    return client


@router.get("/clients/{client_id}", response_model=ClientRead)
def get_client(
    client_id: int,
    db: Session = Depends(get_db),
    _actor: User = Depends(require_permission("clients.read")),
):
    client = db.get(Client, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    if _has_any_role(_actor, {"DEPARTMENT_LEAD"}) and not _has_any_role(
        _actor, {"CEO", "ADMIN", "FINANCE_MANAGER"}
    ):
        department_ids = _department_ids_for_user(db, _actor)
        has_project_access = db.scalar(
            select(func.count(Project.id)).where(
                Project.client_id == client.id,
                or_(
                    Project.manager_user_id == _actor.id,
                    Project.department_id.in_(department_ids) if department_ids else False,
                ),
            )
        )
        if not has_project_access:
            raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.patch("/clients/{client_id}", response_model=ClientRead)
def update_client(
    client_id: int,
    payload: ClientUpdate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("clients.update")),
    _csrf=Depends(require_csrf),
):
    client = db.get(Client, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    changes = payload.model_dump(exclude_unset=True)
    _apply_update(client, changes)
    _add_audit(db, request, actor, "clients.update", "client", client.id, list(changes))
    db.commit()
    db.refresh(client)
    return client


@router.get("/leads", response_model=list[LeadRead])
def list_leads(
    q: str | None = None,
    status_filter: str | None = Query(default=None, alias="status"),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("leads.read")),
):
    statement = select(Lead).order_by(Lead.created_at.desc()).limit(limit).offset(offset)
    if not _has_any_role(actor, {"CEO", "ADMIN"}):
        assigned_scope = [Lead.assigned_to == actor.id]
        if _has_any_role(actor, {"DEPARTMENT_LEAD"}):
            assigned_scope.append(Lead.assigned_to.is_(None))
        statement = statement.where(or_(*assigned_scope))
    if q:
        term = f"%{q.strip()}%"
        statement = statement.where(
            or_(Lead.name.ilike(term), Lead.company_name.ilike(term), Lead.email.ilike(term))
        )
    if status_filter:
        statement = statement.where(Lead.status == status_filter)
    return db.scalars(statement).all()


@router.post("/leads", response_model=LeadRead, status_code=201)
def create_lead(
    payload: LeadCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("leads.create")),
    _csrf=Depends(require_csrf),
):
    if payload.assigned_to and not db.get(User, payload.assigned_to):
        raise HTTPException(status_code=404, detail="Assignee not found")
    lead = Lead(**payload.model_dump())
    db.add(lead)
    db.flush()
    _add_audit(db, request, actor, "leads.create", "lead", lead.id, list(payload.model_fields_set))
    db.commit()
    db.refresh(lead)
    return lead


@router.patch("/leads/{lead_id}", response_model=LeadRead)
def update_lead(
    lead_id: int,
    payload: LeadUpdate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("leads.update")),
    _csrf=Depends(require_csrf),
):
    lead = db.get(Lead, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    if not _has_any_role(actor, {"CEO", "ADMIN"}) and lead.assigned_to not in {
        actor.id,
        None if _has_any_role(actor, {"DEPARTMENT_LEAD"}) else actor.id,
    }:
        raise HTTPException(status_code=404, detail="Lead not found")
    changes = payload.model_dump(exclude_unset=True)
    if changes.get("assigned_to") and not db.get(User, changes["assigned_to"]):
        raise HTTPException(status_code=404, detail="Assignee not found")
    _apply_update(lead, changes)
    _add_audit(db, request, actor, "leads.update", "lead", lead.id, list(changes))
    db.commit()
    db.refresh(lead)
    return lead


@router.post("/leads/{lead_id}/convert", response_model=ClientRead, status_code=201)
def convert_lead_to_client(
    lead_id: int,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("clients.create")),
    _csrf=Depends(require_csrf),
):
    lead = db.get(Lead, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    if lead.converted_client_id:
        raise HTTPException(status_code=409, detail="This lead has already been converted")
    if lead.status == "lost":
        raise HTTPException(status_code=409, detail="A lost lead cannot be converted")
    if not _has_any_role(actor, {"CEO", "ADMIN"}) and lead.assigned_to not in {
        actor.id,
        None if _has_any_role(actor, {"DEPARTMENT_LEAD"}) else actor.id,
    }:
        raise HTTPException(status_code=404, detail="Lead not found")
    client = Client(
        name=(lead.company_name or lead.name).strip(),
        company_name=lead.company_name,
        email=lead.email,
        phone=lead.phone,
        status="active",
        notes=lead.notes,
    )
    db.add(client)
    db.flush()
    lead.status = "won"
    lead.converted_client_id = client.id
    _add_audit(
        db,
        request,
        actor,
        "leads.convert",
        "lead",
        lead.id,
        ["status", "converted_client_id"],
    )
    db.commit()
    db.refresh(client)
    return client


@router.get("/projects", response_model=list[ProjectRead])
def list_projects(
    q: str | None = None,
    status_filter: str | None = Query(default=None, alias="status"),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("projects.read")),
):
    statement = (
        _project_query_for(db, actor)
        .order_by(Project.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    if q:
        statement = statement.where(Project.name.ilike(f"%{q.strip()}%"))
    if status_filter:
        statement = statement.where(Project.status == status_filter)
    return db.scalars(statement).all()


@router.post("/projects", response_model=ProjectRead, status_code=201)
def create_project(
    payload: ProjectCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("projects.create")),
    _csrf=Depends(require_csrf),
):
    values = payload.model_dump()
    _validate_project_references(db, values)
    _validate_project_department_scope(db, actor, values.get("department_id"))
    if not _has_any_role(actor, {"CEO", "ADMIN"}):
        values["manager_user_id"] = actor.id
    project = Project(**values)
    db.add(project)
    db.flush()
    _add_audit(
        db, request, actor, "projects.create", "project", project.id, list(payload.model_fields_set)
    )
    db.commit()
    db.refresh(project)
    return project


@router.get("/projects/{project_id}", response_model=ProjectRead)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("projects.read")),
):
    project = db.get(Project, project_id)
    if not project or not _can_read_project(db, actor, project):
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.patch("/projects/{project_id}", response_model=ProjectRead)
def update_project(
    project_id: int,
    payload: ProjectUpdate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("projects.update")),
    _csrf=Depends(require_csrf),
):
    project = db.get(Project, project_id)
    if not project or not _can_read_project(db, actor, project):
        raise HTTPException(status_code=404, detail="Project not found")
    if not _can_manage_project(db, actor, project):
        raise HTTPException(
            status_code=403, detail="Only the project manager can update this project"
        )
    changes = payload.model_dump(exclude_unset=True)
    _validate_project_references(db, changes)
    if "department_id" in changes:
        _validate_project_department_scope(db, actor, changes["department_id"])
    _apply_update(project, changes)
    _add_audit(db, request, actor, "projects.update", "project", project.id, list(changes))
    db.commit()
    db.refresh(project)
    return project


@router.get("/projects/{project_id}/milestones", response_model=list[MilestoneRead])
def list_project_milestones(
    project_id: int,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("projects.read")),
):
    project = db.get(Project, project_id)
    if not project or not _can_read_project(db, actor, project):
        raise HTTPException(status_code=404, detail="Project not found")
    return db.scalars(
        select(Milestone)
        .where(Milestone.project_id == project.id)
        .order_by(Milestone.due_date.asc().nullslast(), Milestone.id)
    ).all()


@router.post("/projects/{project_id}/milestones", response_model=MilestoneRead, status_code=201)
def create_project_milestone(
    project_id: int,
    payload: MilestoneCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("projects.update")),
    _csrf=Depends(require_csrf),
):
    project = db.get(Project, project_id)
    if not project or not _can_read_project(db, actor, project):
        raise HTTPException(status_code=404, detail="Project not found")
    if not _can_manage_project(db, actor, project):
        raise HTTPException(status_code=403, detail="Only the project manager can add milestones")
    milestone = Milestone(
        project_id=project.id, name=payload.name.strip(), due_date=payload.due_date
    )
    db.add(milestone)
    db.flush()
    _add_audit(
        db,
        request,
        actor,
        "projects.milestones.create",
        "milestone",
        milestone.id,
        ["name", "due_date"],
    )
    db.commit()
    db.refresh(milestone)
    return milestone


@router.patch("/milestones/{milestone_id}", response_model=MilestoneRead)
def update_milestone(
    milestone_id: int,
    payload: MilestoneUpdate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("projects.update")),
    _csrf=Depends(require_csrf),
):
    milestone = db.get(Milestone, milestone_id)
    project = db.get(Project, milestone.project_id) if milestone else None
    if not milestone or not project or not _can_read_project(db, actor, project):
        raise HTTPException(status_code=404, detail="Milestone not found")
    if not _can_manage_project(db, actor, project):
        raise HTTPException(
            status_code=403, detail="Only the project manager can update milestones"
        )
    changes = payload.model_dump(exclude_unset=True)
    for key, value in changes.items():
        setattr(milestone, key, value)
    _add_audit(
        db, request, actor, "projects.milestones.update", "milestone", milestone.id, list(changes)
    )
    db.commit()
    db.refresh(milestone)
    return milestone


@router.get("/projects/{project_id}/comments", response_model=list[ProjectCommentRead])
def list_project_comments(
    project_id: int,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("projects.read")),
):
    project = db.get(Project, project_id)
    if not project or not _can_read_project(db, actor, project):
        raise HTTPException(status_code=404, detail="Project not found")
    return db.scalars(
        select(ProjectComment)
        .where(ProjectComment.project_id == project.id)
        .order_by(ProjectComment.created_at)
    ).all()


@router.post("/projects/{project_id}/comments", response_model=ProjectCommentRead, status_code=201)
def create_project_comment(
    project_id: int,
    payload: ProjectCommentCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("projects.update")),
    _csrf=Depends(require_csrf),
):
    project = db.get(Project, project_id)
    if not project or not _can_read_project(db, actor, project):
        raise HTTPException(status_code=404, detail="Project not found")
    if payload.visibility == "client" and "projects.publish" not in get_permission_keys(
        db, actor.id
    ):
        raise HTTPException(status_code=403, detail="Client publishing permission required")
    if payload.task_id:
        task = db.get(Task, payload.task_id)
        if not task or task.project_id != project.id:
            raise HTTPException(status_code=404, detail="Task not found")
    comment = ProjectComment(
        project_id=project.id,
        task_id=payload.task_id,
        author_user_id=actor.id,
        visibility=payload.visibility,
        body=payload.body.strip(),
    )
    db.add(comment)
    db.flush()
    _add_audit(
        db,
        request,
        actor,
        "projects.comments.create",
        "project_comment",
        comment.id,
        ["visibility", "body"],
    )
    db.commit()
    db.refresh(comment)
    return comment


@router.post(
    "/projects/{project_id}/delivery-approvals",
    response_model=DeliveryApprovalRead,
    status_code=201,
)
def request_delivery_approval(
    project_id: int,
    payload: DeliveryApprovalCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("projects.publish")),
    _csrf=Depends(require_csrf),
):
    project = db.get(Project, project_id)
    if not project or not project.client_id:
        raise HTTPException(status_code=404, detail="Client project not found")
    if not _has_any_role(actor, {"CEO", "ADMIN"}) and project.manager_user_id != actor.id:
        raise HTTPException(
            status_code=403, detail="Only the project manager can request delivery approval"
        )
    approval = DeliveryApproval(
        project_id=project.id,
        client_id=project.client_id,
        requested_by=actor.id,
        decision="pending",
        message=payload.message,
    )
    db.add(approval)
    db.flush()
    client_users = db.scalars(
        select(User)
        .join(user_client_access, user_client_access.c.user_id == User.id)
        .where(
            user_client_access.c.client_id == project.client_id,
            User.is_active.is_(True),
        )
    ).all()
    for client_user in client_users:
        db.add(
            Notification(
                user_id=client_user.id,
                title="Project delivery ready for review",
                body=f"{project.name} is ready for your decision.",
                link=f"/portal/deliveries/{approval.id}",
            )
        )
    _add_audit(
        db,
        request,
        actor,
        "projects.delivery_approval.request",
        "delivery_approval",
        approval.id,
        ["project_id", "client_id"],
    )
    db.commit()
    db.refresh(approval)
    return approval


@router.get("/tasks", response_model=list[TaskRead])
def list_tasks(
    project_id: int | None = None,
    status_filter: str | None = Query(default=None, alias="status"),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("tasks.read")),
):
    statement = (
        select(Task)
        .order_by(Task.due_at.asc().nullslast(), Task.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    if not _has_any_role(actor, {"CEO", "ADMIN"}):
        task_scopes = [
            Task.assigned_to == actor.id,
            Task.created_by == actor.id,
            Task.project_id.in_(
                select(Project.id).where(Project.manager_user_id == actor.id)
            ),
        ]
        if _has_any_role(actor, {"DEPARTMENT_LEAD"}):
            department_ids = _department_ids_for_user(db, actor)
            if department_ids:
                department_members = select(Employee.user_id).where(
                    Employee.department_id.in_(department_ids), Employee.is_active.is_(True)
                )
                task_scopes.append(
                    Task.project_id.in_(
                        select(Project.id).where(Project.department_id.in_(department_ids))
                    )
                )
                standalone_team_tasks = Task.project_id.is_(None)
                task_scopes.extend(
                    [
                        and_(standalone_team_tasks, Task.assigned_to.in_(department_members)),
                        and_(standalone_team_tasks, Task.created_by.in_(department_members)),
                    ]
                )
        statement = statement.where(or_(*task_scopes))
    if project_id is not None:
        statement = statement.where(Task.project_id == project_id)
    if status_filter:
        statement = statement.where(Task.status == status_filter)
    return db.scalars(statement).all()


def _can_access_task(db: Session, actor: User, task: Task) -> bool:
    if _has_any_role(actor, {"CEO", "ADMIN"}) or actor.id in {task.assigned_to, task.created_by}:
        return True
    if task.project_id is not None:
        project = db.get(Project, task.project_id)
        if project and project.manager_user_id == actor.id:
            return True
    else:
        project = None
    if _has_any_role(actor, {"DEPARTMENT_LEAD"}):
        if project and _is_department_lead_for_project(db, actor, project):
            return True
        if project:
            return False
        department_ids = _department_ids_for_user(db, actor)
        if department_ids:
            department_members = set(
                db.scalars(
                    select(Employee.user_id).where(
                        Employee.department_id.in_(department_ids), Employee.is_active.is_(True)
                    )
                ).all()
            )
            return task.assigned_to in department_members or task.created_by in department_members
    return False


@router.get("/tasks/{task_id}/comments", response_model=list[TaskCommentRead])
def list_task_comments(
    task_id: int,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("tasks.read")),
):
    task = db.get(Task, task_id)
    if not task or not _can_access_task(db, actor, task):
        raise HTTPException(status_code=404, detail="Task not found")
    return db.scalars(
        select(TaskComment).where(TaskComment.task_id == task_id).order_by(TaskComment.created_at)
    ).all()


@router.post("/tasks/{task_id}/comments", response_model=TaskCommentRead, status_code=201)
def create_task_comment(
    task_id: int,
    payload: TaskCommentCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("tasks.update")),
    _csrf=Depends(require_csrf),
):
    task = db.get(Task, task_id)
    if not task or not _can_access_task(db, actor, task):
        raise HTTPException(status_code=404, detail="Task not found")
    comment = TaskComment(task_id=task.id, author_user_id=actor.id, body=payload.body.strip())
    db.add(comment)
    db.flush()
    _add_audit(db, request, actor, "tasks.comments.create", "task_comment", comment.id, ["body"])
    db.commit()
    db.refresh(comment)
    return comment


@router.post("/tasks", response_model=TaskRead, status_code=201)
def create_task(
    payload: TaskCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("tasks.create")),
    _csrf=Depends(require_csrf),
):
    values = payload.model_dump()
    _validate_task_references(db, values)
    if values["status"] == "done":
        values["completed_at"] = datetime.now(UTC)
    if values.get("project_id"):
        project = db.get(Project, values["project_id"])
        if not _can_read_project(db, actor, project):
            raise HTTPException(status_code=404, detail="Project not found")
    task = Task(**values, created_by=actor.id)
    db.add(task)
    db.flush()
    _add_audit(db, request, actor, "tasks.create", "task", task.id, list(payload.model_fields_set))
    db.commit()
    db.refresh(task)
    return task


@router.patch("/tasks/{task_id}", response_model=TaskRead)
def update_task(
    task_id: int,
    payload: TaskUpdate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("tasks.update")),
    _csrf=Depends(require_csrf),
):
    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if not _can_access_task(db, actor, task):
        raise HTTPException(status_code=404, detail="Task not found")
    changes = payload.model_dump(exclude_unset=True)
    _validate_task_references(db, changes, task_id=task.id)
    if changes.get("project_id"):
        project = db.get(Project, changes["project_id"])
        if not _can_read_project(db, actor, project):
            raise HTTPException(status_code=404, detail="Project not found")
    if "status" in changes:
        if changes["status"] == "done":
            if task.status != "done" or task.completed_at is None:
                task.completed_at = datetime.now(UTC)
        else:
            task.completed_at = None
    _apply_update(task, changes)
    _add_audit(db, request, actor, "tasks.update", "task", task.id, list(changes))
    db.commit()
    db.refresh(task)
    return task


@router.get("/services", response_model=list[ServiceRead])
def list_services(
    q: str | None = None,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _actor: User = Depends(require_permission("services.read")),
):
    statement = select(Service).order_by(Service.name).limit(limit).offset(offset)
    if q:
        statement = statement.where(Service.name.ilike(f"%{q.strip()}%"))
    if _has_any_role(_actor, {"DEPARTMENT_LEAD"}) and not _has_any_role(
        _actor, {"CEO", "ADMIN", "FINANCE_MANAGER"}
    ):
        department_ids = _department_ids_for_user(db, _actor)
        statement = statement.where(
            or_(Service.department_id.is_(None), Service.department_id.in_(department_ids))
        )
    return db.scalars(statement).all()


@router.post("/services", response_model=ServiceRead, status_code=201)
def create_service(
    payload: ServiceCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("services.create")),
    _csrf=Depends(require_csrf),
):
    service = Service(**payload.model_dump())
    db.add(service)
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Service name already exists") from exc
    _add_audit(
        db, request, actor, "services.create", "service", service.id, list(payload.model_fields_set)
    )
    db.commit()
    db.refresh(service)
    return service


@router.patch("/services/{service_id}", response_model=ServiceRead)
def update_service(
    service_id: int,
    payload: ServiceUpdate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("services.update")),
    _csrf=Depends(require_csrf),
):
    service = db.get(Service, service_id)
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    changes = payload.model_dump(exclude_unset=True)
    _apply_update(service, changes)
    _add_audit(db, request, actor, "services.update", "service", service.id, list(changes))
    _commit(db, "Service name already exists")
    db.refresh(service)
    return service


@router.get("/invoices", response_model=list[InvoiceRead])
def list_invoices(
    status_filter: str | None = Query(default=None, alias="status"),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _actor: User = Depends(require_permission("invoices.read")),
):
    statement = select(Invoice).order_by(Invoice.created_at.desc()).limit(limit).offset(offset)
    if status_filter:
        statement = statement.where(Invoice.status == status_filter)
    return db.scalars(statement).all()


@router.post("/invoices", response_model=InvoiceRead, status_code=201)
def create_invoice(
    payload: InvoiceCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("invoices.create")),
    _csrf=Depends(require_csrf),
):
    if not db.get(Client, payload.client_id):
        raise HTTPException(status_code=404, detail="Client not found")
    if payload.project_id and not db.get(Project, payload.project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    invoice = Invoice(**payload.model_dump())
    db.add(invoice)
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Invoice number already exists") from exc
    _add_audit(
        db,
        request,
        actor,
        "invoices.create",
        "invoice",
        invoice.id,
        ["number", "client_id", "total_minor"],
    )
    db.commit()
    db.refresh(invoice)
    return invoice


@router.patch("/invoices/{invoice_id}", response_model=InvoiceRead)
def update_invoice(
    invoice_id: int,
    payload: InvoiceUpdate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("invoices.update")),
    _csrf=Depends(require_csrf),
):
    invoice = db.get(Invoice, invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if invoice.status != "draft":
        raise HTTPException(status_code=409, detail="Only draft invoices can be edited")
    changes = payload.model_dump(exclude_unset=True)
    if (
        "client_id" in changes
        and changes["client_id"] is not None
        and not db.get(Client, changes["client_id"])
    ):
        raise HTTPException(status_code=404, detail="Client not found")
    if (
        "project_id" in changes
        and changes["project_id"] is not None
        and not db.get(Project, changes["project_id"])
    ):
        raise HTTPException(status_code=404, detail="Project not found")
    _apply_update(invoice, changes)
    _add_audit(db, request, actor, "invoices.update", "invoice", invoice.id, list(changes))
    _commit(db, "Invoice number already exists")
    db.refresh(invoice)
    return invoice
