import httpx
from conftest import TestSessionLocal, login

from app.models import (
    CaseStudy,
    Client,
    FileAsset,
    Invoice,
    Milestone,
    Notification,
    Project,
    User,
    user_client_access,
)
from app.permissions import assign_role
from app.security import hash_password


def test_portal_is_scoped_and_hides_internal_project_finance(client):
    with TestSessionLocal() as db:
        client_a = Client(name="Portal client", status="active")
        client_b = Client(name="Other client", status="active")
        portal_user = User(
            email="portal-user@example.com",
            full_name="Portal User",
            password_hash=hash_password("portal-password"),
        )
        assign_role(db, portal_user, "CLIENT")
        db.add_all([client_a, client_b, portal_user])
        db.flush()
        project_a = Project(
            name="Client project",
            client_id=client_a.id,
            description="Internal delivery notes",
            budget_minor=987654,
            status="active",
        )
        project_b = Project(name="Other project", client_id=client_b.id, status="active")
        db.add_all([project_a, project_b])
        db.flush()
        db.add_all(
            [
                Invoice(number="DRAFT-1", client_id=client_a.id, total_minor=5000, status="draft"),
                Invoice(number="SENT-1", client_id=client_a.id, total_minor=3000, status="sent"),
                Invoice(number="OTHER-1", client_id=client_b.id, total_minor=9000, status="sent"),
            ]
        )
        db.execute(
            user_client_access.insert().values(user_id=portal_user.id, client_id=client_a.id)
        )
        db.commit()

    client.cookies.clear()
    login(client, email="portal-user@example.com", password="portal-password")
    projects = client.get("/api/v1/portal/projects")
    assert projects.status_code == 200
    assert len(projects.json()) == 1
    assert "budget_minor" not in projects.json()[0]
    assert "description" not in projects.json()[0]

    invoices = client.get("/api/v1/portal/invoices")
    assert invoices.status_code == 200
    assert [item["number"] for item in invoices.json()] == ["SENT-1"]


def test_client_cannot_read_another_clients_notification(client):
    with TestSessionLocal() as db:
        employee = User(
            email="employee-notification@example.com",
            full_name="Employee",
            password_hash=hash_password("employee-password"),
        )
        assign_role(db, employee, "EMPLOYEE")
        db.add(employee)
        db.flush()
        db.add(
            Notification(
                user_id=employee.id,
                title="Private",
                body="Only for the employee",
            )
        )
        db.commit()
        notification_id = db.query(Notification).filter_by(user_id=employee.id).one().id

    csrf = login(client)
    assert client.get("/api/v1/notifications").status_code == 200
    assert client.get(f"/api/v1/notifications/{notification_id}").status_code == 405
    response = client.patch(
        f"/api/v1/notifications/{notification_id}",
        json={"read": True},
        headers={"X-CSRF-Token": csrf},
    )
    assert response.status_code == 404


def test_file_upload_rejects_mime_mismatch_and_control_characters(client):
    from app.routers.files import _is_safe_original_name

    assert not _is_safe_original_name("document\x00.txt")
    assert not _is_safe_original_name("document\x7f.txt")
    assert _is_safe_original_name("document.txt")

    csrf = login(client)
    mime_mismatch = client.post(
        "/api/v1/files",
        data={"client_id": ""},
        files={"file": ("document.txt", b"plain text", "application/pdf")},
        headers={"X-CSRF-Token": csrf},
    )
    assert mime_mismatch.status_code == 415


def test_file_sharing_requires_admin_and_a_client_link(client):
    with TestSessionLocal() as db:
        record = FileAsset(
            object_key="a" * 64 + ".pdf",
            original_name="proposal.pdf",
            content_type="application/pdf",
            byte_size=10,
            sha256="b" * 64,
            owner_user_id=1,
        )
        db.add(record)
        db.commit()
        file_id = record.id
    csrf = login(client)
    response = client.patch(
        f"/api/v1/files/{file_id}/sharing",
        json={"client_shared": True},
        headers={"X-CSRF-Token": csrf},
    )
    assert response.status_code == 409


def test_automation_execution_waits_for_approval_and_uses_signed_webhook(client, monkeypatch):
    monkeypatch.setattr("app.routers.automations.settings.n8n_base_url", "http://n8n:5678")
    monkeypatch.setattr(
        "app.routers.automations.settings.n8n_webhook_secret", "test-webhook-secret"
    )
    csrf = login(client)
    created = client.post(
        "/api/v1/automations",
        json={
            "name": "Client onboarding",
            "trigger_type": "manual",
            "external_id": "onboard-client",
            "requires_approval": True,
        },
        headers={"X-CSRF-Token": csrf},
    )
    assert created.status_code == 201
    workflow_id = created.json()["id"]
    active = client.patch(
        f"/api/v1/automations/{workflow_id}/active?is_active=true",
        headers={"X-CSRF-Token": csrf},
    )
    assert active.status_code == 200

    execution = client.post(
        f"/api/v1/automations/{workflow_id}/execute",
        json={"input_summary": {"source": "test"}},
        headers={"X-CSRF-Token": csrf},
    )
    assert execution.status_code == 202
    assert execution.json()["status"] == "awaiting_approval"

    sent_headers = {}

    def fake_post(url, **kwargs):
        sent_headers.update(kwargs["headers"])
        return httpx.Response(200, request=httpx.Request("POST", url))

    monkeypatch.setattr("app.routers.automations.httpx.post", fake_post)
    decision = client.post(
        f"/api/v1/workflow-executions/{execution.json()['id']}/decision",
        json={"decision": "approved", "note": "Reviewed"},
        headers={"X-CSRF-Token": csrf},
    )
    assert decision.status_code == 200
    assert decision.json()["status"] == "completed"
    assert len(sent_headers["X-SCAR-Signature"]) == 64


def test_only_published_case_studies_are_public(client):
    with TestSessionLocal() as db:
        db.add(
            CaseStudy(
                slug="draft-story",
                title="Draft story",
                summary="This is a draft case study summary.",
                body="The draft case study body has enough content for validation.",
                language="en",
                published=False,
                created_by=1,
            )
        )
        db.commit()
    assert client.get("/api/v1/public/case-studies").json() == []
    csrf = login(client)
    created = client.post(
        "/api/v1/website/case-studies",
        json={
            "slug": "published-story",
            "title": "Published story",
            "summary": "A published SCAR GROUP client story.",
            "body": "A longer client story body that is appropriate for the public website.",
            "language": "en",
        },
        headers={"X-CSRF-Token": csrf},
    )
    assert created.status_code == 201
    publish = client.patch(
        f"/api/v1/website/case-studies/{created.json()['id']}",
        json={"published": True},
        headers={"X-CSRF-Token": csrf},
    )
    assert publish.status_code == 200
    assert [item["slug"] for item in client.get("/api/v1/public/case-studies").json()] == [
        "published-story"
    ]


def test_lead_conversion_creates_one_client_and_links_the_lead(client):
    csrf = login(client)
    lead = client.post(
        "/api/v1/leads",
        json={"name": "Prospect", "company_name": "Example Ltd", "email": "lead@example.com"},
        headers={"X-CSRF-Token": csrf},
    )
    assert lead.status_code == 201
    lead_id = lead.json()["id"]
    converted = client.post(f"/api/v1/leads/{lead_id}/convert", headers={"X-CSRF-Token": csrf})
    assert converted.status_code == 201
    assert converted.json()["company_name"] == "Example Ltd"
    assert (
        client.post(f"/api/v1/leads/{lead_id}/convert", headers={"X-CSRF-Token": csrf}).status_code
        == 409
    )
    assert (
        client.get("/api/v1/leads?status=won").json()[0]["converted_client_id"]
        == converted.json()["id"]
    )


def test_task_milestone_must_belong_to_the_same_project(client):
    with TestSessionLocal() as db:
        project_a = Project(name="Project A")
        project_b = Project(name="Project B")
        db.add_all([project_a, project_b])
        db.flush()
        milestone = Milestone(project_id=project_b.id, name="Other project's milestone")
        db.add(milestone)
        db.commit()
        project_a_id = project_a.id
        milestone_id = milestone.id
    csrf = login(client)
    response = client.post(
        "/api/v1/tasks",
        json={"title": "Mismatched task", "project_id": project_a_id, "milestone_id": milestone_id},
        headers={"X-CSRF-Token": csrf},
    )
    assert response.status_code == 422
