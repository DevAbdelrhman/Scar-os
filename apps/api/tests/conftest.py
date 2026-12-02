from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db import Base, get_db
from app.main import app
from app.models import User
from app.permissions import assign_role, seed_roles
from app.security import hash_password

test_engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestSessionLocal = sessionmaker(bind=test_engine, autoflush=False, expire_on_commit=False)


def override_get_db() -> Generator:
    db = TestSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture
def client() -> Generator[TestClient, None, None]:
    Base.metadata.create_all(test_engine)
    app.dependency_overrides[get_db] = override_get_db
    with TestSessionLocal() as db:
        seed_roles(db)
        user = User(
            email="ceo@example.com",
            full_name="SCAR CEO",
            password_hash=hash_password("a-very-long-test-password"),
        )
        assign_role(db, user, "CEO")
        db.add(user)
        db.commit()

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    Base.metadata.drop_all(test_engine)


def login(
    test_client: TestClient,
    email: str = "ceo@example.com",
    password: str = "a-very-long-test-password",
) -> str:
    csrf = test_client.get("/api/v1/auth/csrf").json()["csrf_token"]
    response = test_client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
        headers={"X-CSRF-Token": csrf},
    )
    assert response.status_code == 200, response.text
    return response.headers["x-csrf-token"]
