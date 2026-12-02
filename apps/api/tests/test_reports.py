from datetime import UTC, datetime, timedelta

from conftest import TestSessionLocal, login

from app.models import Department, Employee, Project, Task, User
from app.permissions import assign_role
from app.security import hash_password


def test_task_completion_timestamp_tracks_done_transitions(client):
    csrf = login(client)
    created = client.post(
        "/api/v1/tasks",
        json={"title": "Timestamped task"},
        headers={"X-CSRF-Token": csrf},
    )
    assert created.status_code == 201
    task_id = created.json()["id"]
    assert created.json()["completed_at"] is None

    completed = client.patch(
        f"/api/v1/tasks/{task_id}",
        json={"status": "done"},
        headers={"X-CSRF-Token": csrf},
    )
    assert completed.status_code == 200
    first_completion = completed.json()["completed_at"]
    assert first_completion is not None

    edited = client.patch(
        f"/api/v1/tasks/{task_id}",
        json={"description": "Updated details after completion"},
        headers={"X-CSRF-Token": csrf},
    )
    assert edited.status_code == 200
    assert edited.json()["completed_at"] == first_completion

    reopened = client.patch(
        f"/api/v1/tasks/{task_id}",
        json={"status": "in_progress"},
        headers={"X-CSRF-Token": csrf},
    )
    assert reopened.status_code == 200
    assert reopened.json()["completed_at"] is None


def test_department_workload_counts_and_scopes_members_and_projects(client):
    now = datetime.now(UTC)
    with TestSessionLocal() as db:
        digital = Department(name="SCAR Digital")
        cyber = Department(name="SCAR Cyber")
        lead = User(
            email="digital-lead@example.org",
            full_name="Digital Lead",
            password_hash=hash_password("unused-lead-password"),
        )
        developer = User(
            email="digital-dev@example.org",
            full_name="Digital Developer",
            password_hash=hash_password("unused-dev-password"),
        )
        other = User(
            email="cyber-dev@example.org",
            full_name="Cyber Developer",
            password_hash=hash_password("unused-cyber-password"),
        )
        assign_role(db, lead, "DEPARTMENT_LEAD")
        assign_role(db, developer, "EMPLOYEE")
        assign_role(db, other, "EMPLOYEE")
        db.add_all([digital, cyber, lead, developer, other])
        db.flush()
        db.add_all(
            [
                Employee(user_id=lead.id, department_id=digital.id, job_title="Digital Lead"),
                Employee(user_id=developer.id, department_id=digital.id, job_title="Developer"),
                Employee(user_id=other.id, department_id=cyber.id, job_title="Security Analyst"),
            ]
        )
        digital_project = Project(name="Digital delivery", department_id=digital.id)
        cyber_project = Project(name="Cyber delivery", department_id=cyber.id)
        db.add_all([digital_project, cyber_project])
        db.flush()
        db.add_all(
            [
                Task(
                    title="Overdue implementation",
                    project_id=digital_project.id,
                    assigned_to=developer.id,
                    created_by=1,
                    status="in_progress",
                    due_at=now - timedelta(days=1),
                ),
                Task(
                    title="Blocked review",
                    project_id=digital_project.id,
                    assigned_to=developer.id,
                    created_by=1,
                    status="blocked",
                    due_at=now - timedelta(hours=1),
                ),
                Task(
                    title="Recently completed",
                    project_id=digital_project.id,
                    assigned_to=developer.id,
                    created_by=1,
                    status="done",
                    completed_at=now - timedelta(days=5),
                ),
                Task(
                    title="Older completion",
                    project_id=digital_project.id,
                    assigned_to=developer.id,
                    created_by=1,
                    status="done",
                    completed_at=now - timedelta(days=35),
                ),
                Task(
                    title="Other department task",
                    project_id=cyber_project.id,
                    assigned_to=developer.id,
                    created_by=1,
                    status="todo",
                    due_at=now - timedelta(days=1),
                ),
                Task(
                    title="Other employee task",
                    project_id=cyber_project.id,
                    assigned_to=other.id,
                    created_by=1,
                    status="todo",
                ),
                Task(
                    title="Unassigned digital task",
                    project_id=digital_project.id,
                    created_by=1,
                    status="todo",
                ),
                Task(
                    title="Unassigned cyber task",
                    project_id=cyber_project.id,
                    created_by=1,
                    status="todo",
                ),
            ]
        )
        db.commit()

    login(client, email="digital-lead@example.org", password="unused-lead-password")
    response = client.get("/api/v1/reports/workload")
    assert response.status_code == 200
    report = response.json()
    assert report["scope"] == "department"
    assert {member["full_name"] for member in report["members"]} == {
        "Digital Lead",
        "Digital Developer",
    }
    developer_row = next(
        row for row in report["members"] if row["full_name"] == "Digital Developer"
    )
    assert developer_row["open_tasks"] == 2
    assert developer_row["blocked_tasks"] == 1
    assert developer_row["overdue_tasks"] == 2
    assert developer_row["completed_last_30_days"] == 1
    assert report["totals"]["unassigned_open_tasks"] == 1

    client.cookies.clear()
    login(client)
    company_response = client.get("/api/v1/reports/workload")
    assert company_response.status_code == 200
    company_report = company_response.json()
    assert company_report["scope"] == "company"
    assert {member["full_name"] for member in company_report["members"]} == {
        "SCAR CEO",
        "Digital Lead",
        "Digital Developer",
        "Cyber Developer",
    }
    assert company_report["totals"]["unassigned_open_tasks"] == 2


def test_progress_report_is_scoped_to_department(client):
    with TestSessionLocal() as db:
        digital = Department(name="Digital Progress")
        cyber = Department(name="Cyber Progress")
        lead = User(
            email="progress-lead@example.org",
            full_name="Progress Lead",
            password_hash=hash_password("unused-progress-password"),
        )
        assign_role(db, lead, "DEPARTMENT_LEAD")
        db.add_all([digital, cyber, lead])
        db.flush()
        db.add(Employee(user_id=lead.id, department_id=digital.id, job_title="Lead"))
        db.flush()
        digital_project = Project(name="Digital Project", department_id=digital.id, status="active")
        cyber_project = Project(name="Cyber Project", department_id=cyber.id, status="active")
        db.add_all([digital_project, cyber_project])
        db.flush()
        db.add_all(
            [
                Task(title="Done task", project_id=digital_project.id, created_by=1, status="done"),
                Task(title="Open task", project_id=digital_project.id, created_by=1, status="todo"),
                Task(title="Cyber task", project_id=cyber_project.id, created_by=1, status="todo"),
            ]
        )
        db.commit()

    login(client, email="progress-lead@example.org", password="unused-progress-password")
    response = client.get("/api/v1/reports/progress")
    assert response.status_code == 200
    report = response.json()
    assert [project["name"] for project in report["projects"]] == ["Digital Project"]
    assert report["projects"][0]["completion_percent"] == 50
    assert [department["name"] for department in report["departments"]] == ["Digital Progress"]


def test_employee_progress_report_does_not_expose_department_metrics(client):
    with TestSessionLocal() as db:
        department = Department(name="Private Department")
        employee = User(
            email="progress-employee@example.org",
            full_name="Progress Employee",
            password_hash=hash_password("unused-progress-employee-password"),
        )
        assign_role(db, employee, "EMPLOYEE")
        db.add_all([department, employee])
        db.flush()
        db.add(Employee(user_id=employee.id, department_id=department.id, job_title="Specialist"))
        db.add(
            Project(
                name="My project",
                department_id=department.id,
                manager_user_id=employee.id,
                status="active",
            )
        )
        db.commit()

    login(
        client,
        email="progress-employee@example.org",
        password="unused-progress-employee-password",
    )
    response = client.get("/api/v1/reports/progress")
    assert response.status_code == 200
    assert response.json()["departments"] == []


def test_employee_workload_is_personal_and_finance_role_is_denied(client):
    with TestSessionLocal() as db:
        employee = User(
            email="solo-employee@example.org",
            full_name="Solo Employee",
            password_hash=hash_password("unused-employee-password"),
        )
        finance = User(
            email="finance-manager@example.org",
            full_name="Finance Manager",
            password_hash=hash_password("unused-finance-password"),
        )
        assign_role(db, employee, "EMPLOYEE")
        assign_role(db, finance, "FINANCE_MANAGER")
        db.add_all([employee, finance])
        db.flush()
        db.add(Task(title="Personal task", assigned_to=employee.id, created_by=employee.id))
        db.commit()

    login(client, email="solo-employee@example.org", password="unused-employee-password")
    response = client.get("/api/v1/reports/workload")
    assert response.status_code == 200
    assert response.json()["scope"] == "personal"
    assert [member["full_name"] for member in response.json()["members"]] == ["Solo Employee"]
    assert response.json()["totals"]["open_tasks"] == 1

    client.cookies.clear()
    login(client, email="finance-manager@example.org", password="unused-finance-password")
    assert client.get("/api/v1/reports/workload").status_code == 403
