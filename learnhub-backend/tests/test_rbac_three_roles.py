import os
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

os.environ["ENVIRONMENT"] = "development"
os.environ["JWT_SECRET_KEY"] = "test-secret-key-learnhub-rbac-pytest"

from app.database import Base, get_db
from app.main import app
from app.utils.seed import seed_database


@pytest.fixture(scope="module")
def client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    seed_database(db)
    db.close()

    def override_get_db():
        db_session = TestingSessionLocal()
        try:
            yield db_session
        finally:
            db_session.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def _headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_superadmin_creates_scoped_admin_and_enforces_college_and_permissions(client: TestClient):
    # 1. Super Admin login via dedicated endpoint
    sa_login = client.post(
        "/api/v1/auth/superadmin/login",
        json={
            "identifier": "admin@learnhub.edu",
            "password": "Admin@123",
            "login_type": "superadmin",
        },
    )
    assert sa_login.status_code == 200
    sa_data = sa_login.json()
    assert sa_data["user"]["role"] == "SUPER_ADMIN"
    sa_token = sa_data["access_token"]

    # Super Admin can list permissions & colleges
    perms_res = client.get("/api/v1/superadmin/permissions", headers=_headers(sa_token))
    assert perms_res.status_code == 200
    assert any(p["code"] == "students.create" for p in perms_res.json())

    colleges_res = client.get("/api/v1/admin/colleges", headers=_headers(sa_token))
    assert colleges_res.status_code == 200
    colleges = colleges_res.json()
    assert len(colleges) >= 2
    college1_id = colleges[0]["id"]
    college2_id = colleges[1]["id"]

    # 2. Super Admin creates an Admin scoped ONLY to college1 with specific permissions
    create_admin_res = client.post(
        "/api/v1/superadmin/admins",
        headers=_headers(sa_token),
        json={
            "email": "college1.admin@learnhub.edu",
            "full_name": "College One Admin",
            "password": "AdminUser@123",
            "college_ids": [college1_id],
            "permission_codes": ["dashboard.view", "students.view", "students.create"],
            "must_change_password": False,
        },
    )
    assert create_admin_res.status_code == 201
    admin_info = create_admin_res.json()
    admin_id = admin_info["id"]
    assert admin_info["role"] == "ADMIN"
    assert [c["id"] for c in admin_info["assigned_colleges"]] == [college1_id]

    # 3. Admin logs in via dedicated /api/v1/auth/admin/login
    admin_login = client.post(
        "/api/v1/auth/admin/login",
        json={
            "identifier": "college1.admin@learnhub.edu",
            "password": "AdminUser@123",
            "college_id": college1_id,
            "login_type": "admin",
        },
    )
    assert admin_login.status_code == 200
    admin_data = admin_login.json()
    assert admin_data["user"]["role"] == "ADMIN"
    assert "students.create" in admin_data["user"]["permissions"]
    admin_token = admin_data["access_token"]

    # Admin cannot login to unassigned college
    bad_college_login = client.post(
        "/api/v1/auth/admin/login",
        json={
            "identifier": "college1.admin@learnhub.edu",
            "password": "AdminUser@123",
            "college_id": college2_id,
            "login_type": "admin",
        },
    )
    assert bad_college_login.status_code == 403

    # 4. Admin can create a student in assigned college1, but NOT in college2
    ok_student = client.post(
        "/api/v1/admin/students",
        headers=_headers(admin_token),
        json={
            "email": "scoped.student@college1.edu",
            "full_name": "Scoped Student",
            "college_roll_id": "SCOPED-001",
            "college_id": college1_id,
            "department": "CSE",
            "year": "2nd Year",
            "password": "Student@123",
        },
    )
    assert ok_student.status_code == 201

    cross_college_student = client.post(
        "/api/v1/admin/students",
        headers=_headers(admin_token),
        json={
            "email": "cross.student@college2.edu",
            "full_name": "Cross Student",
            "college_roll_id": "CROSS-001",
            "college_id": college2_id,
            "department": "CSE",
            "year": "2nd Year",
            "password": "Student@123",
        },
    )
    assert cross_college_student.status_code == 403

    # Admin blocked from Super Admin endpoints
    assert client.get("/api/v1/superadmin/admins", headers=_headers(admin_token)).status_code == 403
    assert client.get("/api/v1/superadmin/audit-logs", headers=_headers(admin_token)).status_code == 403

    # 5. Super Admin revokes students.create; Admin immediately loses write access
    revoke_res = client.put(
        f"/api/v1/superadmin/admins/{admin_id}/permissions",
        headers=_headers(sa_token),
        json={"permission_codes": ["dashboard.view", "students.view"]},
    )
    assert revoke_res.status_code == 200

    blocked_create = client.post(
        "/api/v1/admin/students",
        headers=_headers(admin_token),
        json={
            "email": "blocked.student@college1.edu",
            "full_name": "Blocked Student",
            "college_roll_id": "BLOCKED-001",
            "college_id": college1_id,
            "department": "CSE",
            "year": "2nd Year",
            "password": "Student@123",
        },
    )
    assert blocked_create.status_code == 403

    # Audit logs recorded actions
    logs_res = client.get("/api/v1/superadmin/audit-logs", headers=_headers(sa_token))
    assert logs_res.status_code == 200
    assert len(logs_res.json()) >= 3


def test_student_login_and_session_revocation_on_logout(client: TestClient):
    colleges = client.get("/api/v1/colleges").json()
    ksr_id = next(c["id"] for c in colleges if c["code"] == "KSR")
    other_id = next(c["id"] for c in colleges if c["code"] != "KSR")

    # Student cannot log into wrong college
    wrong_college = client.post(
        "/api/v1/auth/student/login",
        json={
            "identifier": "arjun@ksr.edu",
            "password": "Student@123",
            "college_id": other_id,
            "login_type": "student",
        },
    )
    assert wrong_college.status_code in (401, 403)

    # Student logs into matching college
    student_login = client.post(
        "/api/v1/auth/student/login",
        json={
            "identifier": "arjun@ksr.edu",
            "password": "Student@123",
            "college_id": ksr_id,
            "login_type": "student",
        },
    )
    assert student_login.status_code == 200
    student_data = student_login.json()
    assert student_data["user"]["role"] == "STUDENT"
    student_token = student_data["access_token"]

    # Student blocked from admin and superadmin routes
    assert client.get("/api/v1/admin/dashboard", headers=_headers(student_token)).status_code == 403
    assert client.get("/api/v1/superadmin/admins", headers=_headers(student_token)).status_code == 403

    # Token works before logout
    assert client.get("/api/v1/auth/me", headers=_headers(student_token)).status_code == 200

    # Logout revokes session
    logout_res = client.post("/api/v1/auth/logout", headers=_headers(student_token))
    assert logout_res.status_code == 200

    # Token is rejected after logout
    after_logout = client.get("/api/v1/auth/me", headers=_headers(student_token))
    assert after_logout.status_code == 401
