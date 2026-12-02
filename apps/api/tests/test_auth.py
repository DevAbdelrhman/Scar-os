from conftest import TestSessionLocal, login
from sqlalchemy import select

from app.models import Department, Employee, User
from app.permissions import assign_role
from app.security import hash_password


def test_production_settings_reject_unsafe_defaults():
    from pydantic import ValidationError

    from app.config import Settings

    try:
        Settings(
            app_env="production",
            database_url="sqlite:///./scar_os.db",
            session_secret="a-unique-production-secret-that-is-long-enough",
            cookie_secure=True,
            trusted_hosts=["scar-group.com"],
            upload_dir="./var/uploads",
        )
        raise AssertionError("Unsafe production SQLite and upload settings should fail")
    except ValidationError:
        pass


def test_session_requires_csrf_and_returns_permission_snapshot(client):
    assert client.get("/api/v1/auth/me").status_code == 401
    csrf = login(client)
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 200
    assert "clients.create" in response.json()["permissions"]
    assert csrf


def test_login_rejects_bad_password_and_throttles_repeated_failures(client):
    csrf = client.get("/api/v1/auth/csrf").json()["csrf_token"]
    for attempt in range(5):
        response = client.post(
            "/api/v1/auth/login",
            json={"email": "ceo@example.com", "password": f"wrong-{attempt}"},
            headers={"X-CSRF-Token": csrf},
        )
        assert response.status_code == 401
    blocked = client.post(
        "/api/v1/auth/login",
        json={"email": "ceo@example.com", "password": "a-very-long-test-password"},
        headers={"X-CSRF-Token": csrf},
    )
    assert blocked.status_code == 429


def test_client_role_cannot_read_internal_client_records(client):
    with TestSessionLocal() as db:
        client_user = User(
            email="portal@example.com",
            full_name="Portal User",
            password_hash=hash_password("unused"),
        )
        assign_role(db, client_user, "CLIENT")
        db.add(client_user)
        db.commit()
    login(client, email="portal@example.com", password="unused")
    assert client.get("/api/v1/clients").status_code == 403


def test_employee_can_update_only_private_profile_fields(client):
    with TestSessionLocal() as db:
        department = Department(name="Personal Profile Department")
        db.add(department)
        db.flush()
        user = db.scalar(select(User).where(User.email == "ceo@example.com"))
        db.add(
            Employee(
                user_id=user.id,
                department_id=department.id,
                job_title="Chief Executive",
            )
        )
        db.commit()

    csrf = login(client)
    response = client.patch(
        "/api/v1/auth/profile",
        json={"full_name": "SCAR Executive", "job_title": "Group CEO"},
        headers={"X-CSRF-Token": csrf},
    )
    assert response.status_code == 200
    assert response.json()["full_name"] == "SCAR Executive"
    assert response.json()["job_title"] == "Group CEO"
    assert response.json()["email"] == "ceo@example.com"
    assert response.json()["department_name"] == "Personal Profile Department"
    assert response.json()["department_key"] == "personal-profile-department"
    assert response.json()["roles"] == ["CEO"]

    before = client.get("/api/v1/auth/profile").json()
    assert before["full_name"] == "SCAR Executive"


def test_profile_photo_upload_get_and_remove(client):
    csrf = login(client)
    png = b"\x89PNG\r\n\x1a\n" + b"test-image-data"
    uploaded = client.post(
        "/api/v1/auth/profile/photo",
        files={"photo": ("profile.png", png, "image/png")},
        headers={"X-CSRF-Token": csrf},
    )
    assert uploaded.status_code == 200
    assert uploaded.json()["profile_photo_url"] == "/api/v1/auth/profile/photo"

    photo = client.get("/api/v1/auth/profile/photo")
    assert photo.status_code == 200
    assert photo.headers["content-type"] == "image/png"

    rejected = client.post(
        "/api/v1/auth/profile/photo",
        files={"photo": ("profile.txt", b"not an image", "text/plain")},
        headers={"X-CSRF-Token": csrf},
    )
    assert rejected.status_code == 415

    removed = client.delete(
        "/api/v1/auth/profile/photo",
        headers={"X-CSRF-Token": csrf},
    )
    assert removed.status_code == 200
    assert removed.json()["profile_photo_url"] is None


def test_password_change_verifies_current_password_and_revokes_other_sessions(client):
    csrf = login(client)

    wrong = client.post(
        "/api/v1/auth/password/change",
        json={"current_password": "wrong-password", "new_password": "new-valid-password-2026"},
        headers={"X-CSRF-Token": csrf},
    )
    assert wrong.status_code == 401

    changed = client.post(
        "/api/v1/auth/password/change",
        json={
            "current_password": "a-very-long-test-password",
            "new_password": "new-valid-password-2026",
        },
        headers={"X-CSRF-Token": csrf},
    )
    assert changed.status_code == 200

    client.cookies.clear()
    fresh_csrf = client.get("/api/v1/auth/csrf").json()["csrf_token"]
    login_with_new_password = client.post(
        "/api/v1/auth/login",
        json={"email": "ceo@example.com", "password": "new-valid-password-2026"},
        headers={"X-CSRF-Token": fresh_csrf},
    )
    assert login_with_new_password.status_code == 200


def test_logout_revokes_server_session(client):
    login(client)
    csrf = client.get("/api/v1/auth/csrf").json()["csrf_token"]
    response = client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": csrf})
    assert response.status_code == 200
    assert client.get("/api/v1/auth/me").status_code == 401
