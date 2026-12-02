from conftest import TestSessionLocal, login
from sqlalchemy import select

from app.models import AutomationWorkflow, Task, User, WorkflowExecution
from app.permissions import assign_role
from app.security import hash_password


def test_client_write_requires_csrf_and_creates_audited_record(client):
    csrf = login(client)
    body = {"name": "Acme", "company_name": "Acme Ltd", "email": "hello@example.com"}
    assert client.post("/api/v1/clients", json=body).status_code == 403
    response = client.post("/api/v1/clients", json=body, headers={"X-CSRF-Token": csrf})
    assert response.status_code == 201
    assert response.json()["name"] == "Acme"
    assert client.get("/api/v1/clients").json()[0]["company_name"] == "Acme Ltd"


def test_employee_task_list_is_scoped_to_assigned_or_created_records(client):
    with TestSessionLocal() as db:
        employee = User(
            email="employee@example.com",
            full_name="Team Member",
            password_hash=hash_password("unused"),
        )
        assign_role(db, employee, "EMPLOYEE")
        other = User(
            email="other@example.org",
            full_name="Other Member",
            password_hash=hash_password("other-unused"),
        )
        assign_role(db, other, "EMPLOYEE")
        db.add_all([employee, other])
        db.flush()
        db.add_all(
            [
                Task(title="Own task", created_by=employee.id, assigned_to=employee.id),
                Task(title="Private task", created_by=other.id, assigned_to=other.id),
            ]
        )
        db.commit()
    login(client, email="employee@example.com", password="unused")
    rows = client.get("/api/v1/tasks").json()
    assert [row["title"] for row in rows] == ["Own task"]


def test_project_creation_rejects_unknown_client(client):
    csrf = login(client)
    response = client.post(
        "/api/v1/projects",
        json={"name": "Website", "client_id": 9999},
        headers={"X-CSRF-Token": csrf},
    )
    assert response.status_code == 404


def test_public_lead_intake_stores_real_lead_and_honeypot_is_ignored(client):
    response = client.post(
        "/api/v1/public/leads",
        json={
            "name": "A prospect",
            "email": "prospect@example.com",
            "message": "We need a secure website.",
        },
    )
    assert response.status_code == 202
    rows = client.get("/api/v1/health")
    assert rows.status_code == 200
    csrf = login(client)
    leads = client.get("/api/v1/leads", headers={"X-CSRF-Token": csrf})
    assert leads.status_code == 200
    assert leads.json()[0]["source"] == "public_website"

    client.post(
        "/api/v1/public/leads",
        json={
            "name": "Bot",
            "email": "bot@example.net",
            "message": "Spam message here",
            "website": "https://spam.test",
        },
    )
    leads_after = client.get("/api/v1/leads")
    assert len(leads_after.json()) == 1


def test_task_hierarchy_rejects_cycles_and_task_comments_follow_task_scope(client):
    csrf = login(client)
    parent_response = client.post(
        "/api/v1/tasks",
        json={"title": "Parent task"},
        headers={"X-CSRF-Token": csrf},
    )
    assert parent_response.status_code == 201
    parent = parent_response.json()

    child_response = client.post(
        "/api/v1/tasks",
        json={"title": "Subtask", "parent_task_id": parent["id"]},
        headers={"X-CSRF-Token": csrf},
    )
    assert child_response.status_code == 201
    child = child_response.json()
    assert child["parent_task_id"] == parent["id"]

    cycle_response = client.patch(
        f"/api/v1/tasks/{parent['id']}",
        json={"parent_task_id": child["id"]},
        headers={"X-CSRF-Token": csrf},
    )
    assert cycle_response.status_code == 422

    comment_response = client.post(
        f"/api/v1/tasks/{child['id']}/comments",
        json={"body": "I have started this subtask."},
        headers={"X-CSRF-Token": csrf},
    )
    assert comment_response.status_code == 201
    assert comment_response.json()["body"] == "I have started this subtask."
    assert len(client.get(f"/api/v1/tasks/{child['id']}/comments").json()) == 1

    with TestSessionLocal() as db:
        employee = User(
            email="task-reader@example.org",
            full_name="Task Reader",
            password_hash=hash_password("unused"),
        )
        assign_role(db, employee, "EMPLOYEE")
        db.add(employee)
        db.commit()
    login(client, email="task-reader@example.org", password="unused")
    assert client.get(f"/api/v1/tasks/{child['id']}/comments").status_code == 404


def test_career_application_is_private_and_admin_can_review_it(client):
    response = client.post(
        "/api/v1/public/careers",
        json={
            "full_name": "Future Teammate",
            "email": "candidate@example.org",
            "role_interest": "Backend engineering",
            "portfolio_url": "https://example.org/work",
            "message": "I am interested in contributing to the engineering team.",
            "language": "en",
            "consent": True,
        },
    )
    assert response.status_code == 202
    assert "candidate@example.org" not in response.text

    csrf = login(client)
    rows = client.get("/api/v1/website/careers")
    assert rows.status_code == 200
    submission = rows.json()[0]
    assert submission["email"] == "candidate@example.org"
    assert submission["status"] == "new"

    update = client.patch(
        f"/api/v1/website/careers/{submission['id']}/status",
        json={"status": "reviewing"},
        headers={"X-CSRF-Token": csrf},
    )
    assert update.status_code == 200
    assert update.json()["status"] == "reviewing"

    with TestSessionLocal() as db:
        employee = User(
            email="career-reader@example.org",
            full_name="Employee",
            password_hash=hash_password("unused"),
        )
        assign_role(db, employee, "EMPLOYEE")
        db.add(employee)
        db.commit()
    login(client, email="career-reader@example.org", password="unused")
    assert client.get("/api/v1/website/careers").status_code == 403


def test_automation_retry_enforces_attempt_limit(client):
    csrf = login(client)
    with TestSessionLocal() as db:
        ceo = db.scalar(select(User).where(User.email == "ceo@example.com"))
        workflow = AutomationWorkflow(
            name="Retry boundary",
            trigger_type="manual",
            external_id="retry_boundary",
            is_active=True,
            requires_approval=False,
            created_by=ceo.id,
        )
        db.add(workflow)
        db.flush()
        execution = WorkflowExecution(
            workflow_id=workflow.id,
            requested_by=ceo.id,
            status="failed",
            attempt_count=3,
            input_summary={},
            output_summary={},
            error_summary="Retry limit reached",
        )
        db.add(execution)
        db.commit()
        execution_id = execution.id

    response = client.post(
        f"/api/v1/workflow-executions/{execution_id}/retry",
        headers={"X-CSRF-Token": csrf},
    )
    assert response.status_code == 409
    assert "3-attempt limit" in response.json()["detail"]
