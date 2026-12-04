import os
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

# Configure isolated test environment before importing app
os.environ["ENVIRONMENT"] = "development"
os.environ["JWT_SECRET_KEY"] = "test-secret-key-learnhub-pytest"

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


def _login(client: TestClient, identifier: str, password: str, college_id: int, login_type: str):
    return client.post(
        "/api/v1/auth/login",
        json={
            "identifier": identifier,
            "password": password,
            "college_id": college_id,
            "login_type": login_type,
            "remember_me": False,
        },
    )


def test_college_selection_and_auth_isolation(client: TestClient):
    res = client.get("/api/v1/colleges")
    assert res.status_code == 200
    colleges = res.data if hasattr(res, "data") else res.json()
    codes = {c["code"]: c["id"] for c in colleges}
    assert {"KSR", "JKKM", "JKKN"}.issubset(codes.keys())

    # Student from KSR cannot log in after selecting JKKM
    bad_college = _login(client, "arjun@ksr.edu", "Student@123", codes["JKKM"], "student")
    assert bad_college.status_code == 403

    # Student cannot log in via Admin Login
    bad_role = _login(client, "arjun@ksr.edu", "Student@123", codes["KSR"], "admin")
    assert bad_role.status_code == 403

    # Valid KSR student login using College Roll ID
    ok_student = _login(client, "KSR2026001", "Student@123", codes["KSR"], "student")
    assert ok_student.status_code == 200
    assert ok_student.json()["user"]["college_code"] == "KSR"

    # Valid Super Admin login
    ok_admin = _login(client, "admin@learnhub.edu", "Admin@123", codes["KSR"], "superadmin")
    assert ok_admin.status_code == 200
    assert ok_admin.json()["user"]["role"] == "SUPER_ADMIN"


def test_admin_dashboard_and_crud(client: TestClient):
    colleges = client.get("/api/v1/colleges").json()
    ksr_id = next(c["id"] for c in colleges if c["code"] == "KSR")
    admin_token = _login(client, "admin@learnhub.edu", "Admin@123", ksr_id, "superadmin").json()["access_token"]
    headers = {"Authorization": f"Bearer {admin_token}"}

    dash = client.get("/api/v1/admin/dashboard", headers=headers)
    assert dash.status_code == 200
    assert dash.json()["total_colleges"] >= 3

    # Create a new college
    new_col = client.post(
        "/api/v1/admin/colleges",
        headers=headers,
        json={"name": "Demo Engineering College", "code": "DEC", "address": "Salem"},
    )
    assert new_col.status_code == 201
    dec_id = new_col.json()["id"]

    # Create student in DEC
    new_st = client.post(
        "/api/v1/admin/students",
        headers=headers,
        json={
            "college_id": dec_id,
            "email": "meera@dec.edu",
            "college_roll_id": "DEC2026001",
            "full_name": "Meera Nair",
            "password": "Password@123",
            "department": "CSE",
        },
    )
    assert new_st.status_code == 201


def test_course_enrollment_progress_and_certificate(client: TestClient):
    colleges = client.get("/api/v1/colleges").json()
    ksr_id = next(c["id"] for c in colleges if c["code"] == "KSR")
    token = _login(client, "arjun@ksr.edu", "Student@123", ksr_id, "student").json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    courses = client.get("/api/v1/courses", headers=headers).json()
    assert len(courses) >= 1
    target_course = courses[-1]  # smallest seeded course
    cid = target_course["id"]

    enroll = client.post(f"/api/v1/courses/{cid}/enroll", headers=headers)
    assert enroll.status_code == 200

    detail = client.get(f"/api/v1/courses/{cid}", headers=headers).json()
    lesson_ids = [l["id"] for s in detail["sections"] for l in s["lessons"]]
    assert len(lesson_ids) >= 1

    last_resp = None
    for lid in lesson_ids:
        last_resp = client.post(
            f"/api/v1/lessons/{lid}/complete",
            headers=headers,
            json={"is_completed": True, "watched_seconds": 300},
        )
        assert last_resp.status_code == 200

    assert last_resp is not None
    assert last_resp.json()["is_completed"] is True
    assert last_resp.json()["certificate_code"] is not None

    certs = client.get("/api/v1/certificates", headers=headers).json()
    assert any(c["course_id"] == cid for c in certs)


def test_resume_builder_and_pdf_isolation(client: TestClient):
    colleges = client.get("/api/v1/colleges").json()
    ksr_id = next(c["id"] for c in colleges if c["code"] == "KSR")
    jkkm_id = next(c["id"] for c in colleges if c["code"] == "JKKM")

    ksr_token = _login(client, "arjun@ksr.edu", "Student@123", ksr_id, "student").json()["access_token"]
    jkkm_token = _login(client, "priya@jkkm.edu", "Student@123", jkkm_id, "student").json()["access_token"]

    templates_res = client.get("/api/v1/resume-templates", headers={"Authorization": f"Bearer {ksr_token}"})
    assert templates_res.status_code == 200
    templates = templates_res.json()
    assert len(templates) == 2
    tpl_id = templates[0]["id"]

    create_res = client.post(
        "/api/v1/resumes",
        headers={"Authorization": f"Bearer {ksr_token}"},
        json={
            "title": "Arjun SDE Resume",
            "template_id": tpl_id,
            "template_name": templates[0]["template_name"],
            "full_name": "Arjun Karthik",
            "email": "arjun@ksr.edu",
            "phone": "9876543210",
            "career_objective": "Building scalable full-stack web apps with React and FastAPI.",
            "education": [
                {
                    "institution_name": "KSR College of Engineering",
                    "degree": "B.E",
                    "department": "CSE",
                    "year_of_passing": "2026",
                    "score": "8.9 CGPA",
                    "order_index": 1,
                }
            ],
            "skills": [
                {"category": "programming_languages", "skill_name": "Python", "order_index": 1}
            ],
            "projects": [
                {
                    "title": "LearnHub LMS",
                    "description": "Multi-college LMS platform",
                    "technologies": "React, FastAPI, PostgreSQL",
                    "order_index": 1,
                }
            ],
        },
    )
    assert create_res.status_code == 201
    resume_id = create_res.json()["id"]

    # PDF generation succeeds for owner
    pdf_res = client.get(
        f"/api/v1/resumes/{resume_id}/pdf",
        headers={"Authorization": f"Bearer {ksr_token}"},
    )
    assert pdf_res.status_code == 200
    assert pdf_res.content[:4] == b"%PDF"

    # Cross-college / cross-student access blocked
    forbidden_res = client.get(
        f"/api/v1/resumes/{resume_id}",
        headers={"Authorization": f"Bearer {jkkm_token}"},
    )
    assert forbidden_res.status_code == 403


def test_online_test_and_scoring(client: TestClient):
    colleges = client.get("/api/v1/colleges").json()
    ksr_id = next(c["id"] for c in colleges if c["code"] == "KSR")
    token = _login(client, "arjun@ksr.edu", "Student@123", ksr_id, "student").json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    tests = client.get("/api/v1/tests", headers=headers).json()
    assert len(tests) >= 5
    test_id = tests[0]["id"]

    start_res = client.post(f"/api/v1/tests/{test_id}/start", headers=headers)
    assert start_res.status_code == 200
    payload = start_res.json()
    attempt_id = payload["attempt_id"]

    # Verify correct answers are NOT leaked to student during test
    for q in payload["test"]["questions"]:
        for opt in q["options"]:
            assert "is_correct" not in opt

    answers = [
        {"question_id": q["id"], "selected_option_id": q["options"][0]["id"], "is_marked_for_review": False}
        for q in payload["test"]["questions"]
    ]
    submit_res = client.post(
        f"/api/v1/tests/{test_id}/submit",
        headers=headers,
        json={"attempt_id": attempt_id, "answers": answers, "auto_submitted": False},
    )
    assert submit_res.status_code == 200
    result = submit_res.json()
    assert result["total_marks"] > 0
    assert len(result["questions"]) == len(payload["test"]["questions"])


def test_super_admin_sample_aptitude_and_technical_tests_for_all_colleges(client: TestClient):
    colleges = client.get("/api/v1/colleges").json()
    ksr_id = next(c["id"] for c in colleges if c["code"] == "KSR")
    jkkm_id = next(c["id"] for c in colleges if c["code"] == "JKKM")

    admin_token = _login(client, "admin@learnhub.edu", "Admin@123", ksr_id, "superadmin").json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # 1. List available sample presets
    presets_res = client.get("/api/v1/admin/tests/samples", headers=admin_headers)
    assert presets_res.status_code == 200
    presets = presets_res.json()
    keys = {p["key"] for p in presets}
    assert "aptitude_ratios_prob" in keys
    assert "technical_dsa_networks" in keys

    # 2. Seed sample aptitude + technical tests for all colleges (college_id = None)
    seed_res = client.post(
        "/api/v1/admin/tests/samples",
        headers=admin_headers,
        json={
            "sample_keys": ["aptitude_ratios_prob", "technical_dsa_networks"],
            "college_id": None,
            "is_published": True,
            "replace_existing": True,
        },
    )
    assert seed_res.status_code == 201
    created = seed_res.json()
    assert len(created) == 2
    assert all(t["college_id"] is None and t["is_published"] is True for t in created)

    # 3. Verify students from both KSR and JKKM can see Aptitude & Technical tests
    for stu_email, col_id in [("arjun@ksr.edu", ksr_id), ("priya@jkkm.edu", jkkm_id)]:
        stu_token = _login(client, stu_email, "Student@123", col_id, "student").json()["access_token"]
        res = client.get(
            "/api/v1/tests?category=APTITUDE,TECHNICAL",
            headers={"Authorization": f"Bearer {stu_token}"},
        )
        assert res.status_code == 200
        titles = {t["title"] for t in res.json()}
        assert "Quantitative Aptitude: Ratios, Averages & Probability" in titles
        assert "Technical Assessment: Data Structures, Algorithms & Networks" in titles
