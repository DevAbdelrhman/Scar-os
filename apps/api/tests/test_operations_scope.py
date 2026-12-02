from datetime import date

from conftest import TestSessionLocal, login
from sqlalchemy import select

from app.models import (
    AttendanceRecord,
    Client,
    Department,
    Employee,
    FileAsset,
    Lead,
    Project,
    Service,
    SupportTicket,
    Task,
    User,
    UserSession,
)
from app.permissions import assign_role
from app.security import hash_password


def test_only_ceo_can_delete_another_account(client):
    with TestSessionLocal() as db:
        member = User(
            email="delete-member@example.org",
            full_name="Delete Member",
            password_hash=hash_password("unused-delete-password"),
        )
        lead = User(
            email="delete-lead@example.org",
            full_name="Delete Lead",
            password_hash=hash_password("unused-lead-password"),
        )
        assign_role(db, member, "EMPLOYEE")
        assign_role(db, lead, "DEPARTMENT_LEAD")
        db.add_all([member, lead])
        db.flush()
        employee = Employee(user_id=member.id, job_title="Member")
        db.add(employee)
        db.commit()
        member_id = member.id
        lead_id = lead.id
        employee_id = employee.id

    client.cookies.clear()
    login(client, email="delete-member@example.org", password="unused-delete-password")
    client.cookies.clear()
    csrf = login(client)
    before_summary = client.get("/api/v1/dashboard/summary").json()

    self_delete = client.request(
        "DELETE",
        "/api/v1/users/1",
        headers={"X-CSRF-Token": csrf},
    )
    assert self_delete.status_code == 409

    deleted = client.request(
        "DELETE",
        f"/api/v1/users/{member_id}",
        headers={"X-CSRF-Token": csrf},
    )
    assert deleted.status_code == 204
    repeated_delete = client.request(
        "DELETE",
        f"/api/v1/users/{member_id}",
        headers={"X-CSRF-Token": csrf},
    )
    assert repeated_delete.status_code == 204

    with TestSessionLocal() as db:
        retained_user = db.get(User, member_id)
        assert retained_user is not None
        assert retained_user.is_active is False
        assert db.get(Employee, employee_id) is not None
        member_session = db.scalar(
            select(UserSession).where(UserSession.user_id == member_id)
        )
        assert member_session is not None
        assert member_session.revoked_at is not None

    listed_users = client.get("/api/v1/users").json()
    assert member_id not in {user["id"] for user in listed_users}
    listed_employees = client.get("/api/v1/employees").json()
    assert employee_id not in {employee["id"] for employee in listed_employees}
    after_summary = client.get("/api/v1/dashboard/summary").json()
    assert after_summary["active_team_members"] == before_summary["active_team_members"] - 1

    client.cookies.clear()
    denied_login = client.post(
        "/api/v1/auth/login",
        json={"email": "delete-member@example.org", "password": "unused-delete-password"},
        headers={"X-CSRF-Token": client.get("/api/v1/auth/csrf").json()["csrf_token"]},
    )
    assert denied_login.status_code == 401

    lead_csrf = client.get("/api/v1/auth/csrf").json()["csrf_token"]
    lead_login = client.post(
        "/api/v1/auth/login",
        json={"email": "delete-lead@example.org", "password": "unused-lead-password"},
        headers={"X-CSRF-Token": lead_csrf},
    )
    assert lead_login.status_code == 200
    lead_delete = client.request(
        "DELETE",
        f"/api/v1/users/{lead_id}",
        headers={"X-CSRF-Token": lead_login.headers["x-csrf-token"]},
    )
    assert lead_delete.status_code == 403


def test_only_ceo_resets_passwords_and_assigns_departments(client):
    with TestSessionLocal() as db:
        department = Department(name="Cyber Operations")
        lead = User(
            email="lead@example.org",
            full_name="Department Lead",
            password_hash=hash_password("unused-lead-password"),
        )
        member = User(
            email="member@example.org",
            full_name="Team Member",
            password_hash=hash_password("unused-member-password"),
        )
        assign_role(db, lead, "DEPARTMENT_LEAD")
        assign_role(db, member, "EMPLOYEE")
        db.add_all([department, lead, member])
        db.flush()
        db.add(Employee(user_id=member.id, department_id=None, job_title="Member"))
        db.commit()
        member_id = member.id

    login(client, email="lead@example.org", password="unused-lead-password")
    lead_reset = client.post(
        f"/api/v1/users/{member_id}/password-reset",
        json={"new_password": "new-member-password-2026"},
    )
    assert lead_reset.status_code == 403

    client.cookies.clear()
    csrf = login(client)
    reset = client.post(
        f"/api/v1/users/{member_id}/password-reset",
        json={"new_password": "new-member-password-2026"},
        headers={"X-CSRF-Token": csrf},
    )
    assert reset.status_code == 204

    assignment = client.patch(
        f"/api/v1/users/{member_id}/department",
        json={"department_id": department.id, "make_department_lead": True},
        headers={"X-CSRF-Token": csrf},
    )
    assert assignment.status_code == 200


def test_department_lead_project_and_task_access_is_scoped(client):
    with TestSessionLocal() as db:
        digital = Department(name="SCAR Digital")
        cyber = Department(name="SCAR Cyber")
        lead = User(
            email="scope-lead@example.org",
            full_name="Digital Lead",
            password_hash=hash_password("unused-scope-password"),
        )
        digital_member = User(
            email="scope-digital@example.org",
            full_name="Digital Member",
            password_hash=hash_password("unused-member-password"),
        )
        cyber_manager = User(
            email="scope-cyber@example.org",
            full_name="Cyber Manager",
            password_hash=hash_password("unused-manager-password"),
        )
        assign_role(db, lead, "DEPARTMENT_LEAD")
        assign_role(db, digital_member, "EMPLOYEE")
        assign_role(db, cyber_manager, "EMPLOYEE")
        db.add_all([digital, cyber, lead, digital_member, cyber_manager])
        db.flush()
        db.add_all(
            [
                Employee(user_id=lead.id, department_id=digital.id, job_title="Lead"),
                Employee(
                    user_id=digital_member.id, department_id=digital.id, job_title="Developer"
                ),
                Employee(
                    user_id=cyber_manager.id, department_id=cyber.id, job_title="Manager"
                ),
            ]
        )
        digital_client = Client(name="Digital client")
        cyber_client = Client(name="Cyber client")
        managed_client = Client(name="Managed client")
        unlinked_client = Client(name="Unlinked client")
        db.add_all([digital_client, cyber_client, managed_client, unlinked_client])
        db.flush()
        department_project = Project(
            name="Digital project",
            department_id=digital.id,
            manager_user_id=cyber_manager.id,
            client_id=digital_client.id,
            status="active",
        )
        foreign_project = Project(
            name="Cyber project",
            department_id=cyber.id,
            manager_user_id=cyber_manager.id,
            client_id=cyber_client.id,
            status="active",
        )
        managed_foreign_project = Project(
            name="Cross-department project",
            department_id=cyber.id,
            manager_user_id=lead.id,
            client_id=managed_client.id,
        )
        db.add_all([department_project, foreign_project, managed_foreign_project])
        db.flush()
        department_task = Task(
            title="Digital task",
            project_id=department_project.id,
            assigned_to=digital_member.id,
            created_by=1,
            status="in_progress",
        )
        foreign_task = Task(
            title="Cyber task",
            project_id=foreign_project.id,
            assigned_to=cyber_manager.id,
            created_by=cyber_manager.id,
        )
        managed_task = Task(
            title="Managed cross-department task",
            project_id=managed_foreign_project.id,
            assigned_to=cyber_manager.id,
            created_by=cyber_manager.id,
            status="todo",
        )
        standalone_team_task = Task(
            title="Digital standalone task", assigned_to=digital_member.id, created_by=1
        )
        db.add_all([department_task, foreign_task, managed_task, standalone_team_task])
        cyber_employee_id = db.scalar(
            select(Employee.id).where(Employee.user_id == cyber_manager.id)
        )
        cyber_ticket = SupportTicket(
            client_id=cyber_client.id,
            opened_by=cyber_manager.id,
            assigned_to=cyber_manager.id,
            subject="Cyber client issue",
            description="Outside the department scope",
        )
        db.add_all(
            [
                Lead(name="Digital lead", assigned_to=lead.id),
                Lead(name="Unassigned lead"),
                Lead(name="Cyber lead", assigned_to=cyber_manager.id),
                Service(name="Digital service", department_id=digital.id),
                Service(name="Cyber service", department_id=cyber.id),
                Service(name="Shared service"),
                SupportTicket(
                    client_id=digital_client.id,
                    opened_by=cyber_manager.id,
                    assigned_to=cyber_manager.id,
                    subject="Digital client issue",
                    description="Relevant to the department project",
                ),
                cyber_ticket,
                FileAsset(
                    object_key="digital-client.pdf",
                    original_name="digital-client.pdf",
                    content_type="application/pdf",
                    byte_size=8,
                    sha256="a" * 64,
                    owner_user_id=cyber_manager.id,
                    client_id=digital_client.id,
                ),
                FileAsset(
                    object_key="cyber-client.pdf",
                    original_name="cyber-client.pdf",
                    content_type="application/pdf",
                    byte_size=8,
                    sha256="b" * 64,
                    owner_user_id=cyber_manager.id,
                    client_id=cyber_client.id,
                ),
                FileAsset(
                    object_key="team-private.txt",
                    original_name="team-private.txt",
                    content_type="text/plain; charset=utf-8",
                    byte_size=4,
                    sha256="c" * 64,
                    owner_user_id=digital_member.id,
                ),
                AttendanceRecord(
                    employee_id=db.scalar(
                        select(Employee.id).where(Employee.user_id == lead.id)
                    ),
                    work_date=date(2026, 1, 5),
                    recorded_by=1,
                ),
                AttendanceRecord(
                    employee_id=db.scalar(
                        select(Employee.id).where(Employee.user_id == cyber_manager.id)
                    ),
                    work_date=date(2026, 1, 5),
                    recorded_by=1,
                ),
            ]
        )
        db.commit()
        department_project_id = department_project.id
        foreign_project_id = foreign_project.id
        managed_project_id = managed_foreign_project.id
        department_task_id = department_task.id
        foreign_task_id = foreign_task.id
        cyber_client_id = cyber_client.id
        cyber_ticket_id = cyber_ticket.id

    csrf = login(client, email="scope-lead@example.org", password="unused-scope-password")

    projects = client.get("/api/v1/projects")
    assert projects.status_code == 200
    project_names = {row["name"] for row in projects.json()}
    assert project_names == {"Digital project", "Cross-department project"}
    assert client.get(f"/api/v1/projects/{foreign_project_id}").status_code == 404
    assert client.get(f"/api/v1/projects/{managed_project_id}").status_code == 200

    departments = client.get("/api/v1/departments")
    assert [row["name"] for row in departments.json()] == ["SCAR Digital"]
    employees = client.get("/api/v1/employees")
    assert {row["job_title"] for row in employees.json()} == {"Lead", "Developer"}
    visible_clients = client.get("/api/v1/clients")
    assert {row["name"] for row in visible_clients.json()} == {"Digital client", "Managed client"}
    assert client.get(f"/api/v1/clients/{cyber_client_id}").status_code == 404
    visible_services = client.get("/api/v1/services")
    assert {row["name"] for row in visible_services.json()} == {
        "Digital service",
        "Shared service",
    }
    tickets = client.get("/api/v1/tickets")
    assert {row["subject"] for row in tickets.json()} == {"Digital client issue"}
    hidden_ticket_update = client.patch(
        f"/api/v1/tickets/{cyber_ticket_id}",
        json={"status": "resolved"},
        headers={"X-CSRF-Token": csrf},
    )
    assert hidden_ticket_update.status_code == 404
    files = client.get("/api/v1/files")
    assert {row["original_name"] for row in files.json()} == {
        "digital-client.pdf",
        "team-private.txt",
    }
    attendance = client.get("/api/v1/attendance")
    assert len(attendance.json()) == 1
    cross_department_attendance = client.post(
        "/api/v1/attendance",
        json={
            "employee_id": cyber_employee_id,
            "work_date": "2026-01-06",
            "status": "present",
        },
        headers={"X-CSRF-Token": csrf},
    )
    assert cross_department_attendance.status_code == 403

    updated_department_project = client.patch(
        f"/api/v1/projects/{department_project_id}",
        json={"description": "Updated by the department lead"},
        headers={"X-CSRF-Token": csrf},
    )
    assert updated_department_project.status_code == 200
    moved_project = client.patch(
        f"/api/v1/projects/{department_project_id}",
        json={"department_id": 2},
        headers={"X-CSRF-Token": csrf},
    )
    assert moved_project.status_code == 403

    tasks = client.get("/api/v1/tasks")
    assert tasks.status_code == 200
    task_names = {row["title"] for row in tasks.json()}
    assert task_names == {
        "Digital task",
        "Managed cross-department task",
        "Digital standalone task",
    }
    assert client.get(f"/api/v1/tasks/{foreign_task_id}/comments").status_code == 404
    assert client.get(f"/api/v1/tasks/{department_task_id}/comments").status_code == 200

    hidden_task_update = client.patch(
        f"/api/v1/tasks/{foreign_task_id}",
        json={"title": "Unauthorized edit"},
        headers={"X-CSRF-Token": csrf},
    )
    assert hidden_task_update.status_code == 404

    report = client.get("/api/v1/reports/operations")
    assert report.status_code == 200
    assert report.json() == {"active_projects": 1, "open_tasks": 3, "open_leads": 2}
    dashboard = client.get("/api/v1/dashboard/summary")
    assert dashboard.status_code == 200
    assert dashboard.json()["active_projects"] == 1
    assert dashboard.json()["pending_tasks"] == 3

    from app.routers.assistant import _context

    with TestSessionLocal() as db:
        lead_user = db.scalar(select(User).where(User.email == "scope-lead@example.org"))
        assert _context(db, lead_user) == {
            "active_clients": 2,
            "open_leads": 2,
            "active_projects": 1,
            "open_tasks": 3,
        }
