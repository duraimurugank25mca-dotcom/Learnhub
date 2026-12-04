from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile, status
from sqlalchemy import case, func, or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import require_permission, resolve_admin_college_scope
from app.models.assessment import Test, TestAttempt
from app.models.auth import College, User
from app.models.course import Course, Enrollment
from app.models.resume import Resume
from app.schemas.admin import (
    AdminDashboardStats,
    CollegeSummaryStat,
    StudentCreate,
    StudentOut,
    StudentUpdate,
)
from app.schemas.assessment import TestResultSummaryOut
from app.schemas.auth import CollegeCreate, CollegeOut, CollegeUpdate, CollegeWithStatsOut
from app.services.audit import log_audit
from app.services.storage import storage_service
from app.utils.security import hash_password

router = APIRouter(prefix="/admin", tags=["Admin Management"])


def _serialize_student(user: User) -> StudentOut:
    return StudentOut(
        id=user.id,
        college_id=user.college_id,
        college_name=user.college.name if user.college else None,
        college_code=user.college.code if user.college else None,
        email=user.email,
        college_roll_id=user.college_roll_id,
        full_name=user.full_name,
        role=user.role,
        phone=user.phone,
        department=user.department,
        year_of_study=user.year_of_study,
        is_active=user.is_active,
        created_at=user.created_at,
    )


def _fetch_college_aggregates(db: Session) -> tuple[dict, dict, dict]:
    """Compute per-college student, enrollment, and test-attempt metrics in 3 grouped queries."""
    student_rows = (
        db.query(
            User.college_id,
            func.count(User.id),
            func.coalesce(func.sum(case((User.is_active.is_(True), 1), else_=0)), 0),
        )
        .filter(User.role == "STUDENT", User.college_id.isnot(None))
        .group_by(User.college_id)
        .all()
    )
    student_map = {cid: (int(total), int(active)) for cid, total, active in student_rows}

    enroll_rows = (
        db.query(
            Enrollment.college_id,
            func.count(Enrollment.id),
            func.coalesce(func.sum(case((Enrollment.is_completed.is_(True), 1), else_=0)), 0),
        )
        .filter(Enrollment.college_id.isnot(None))
        .group_by(Enrollment.college_id)
        .all()
    )
    enroll_map = {cid: (int(total), int(completed)) for cid, total, completed in enroll_rows}

    attempt_rows = (
        db.query(
            TestAttempt.college_id,
            func.count(TestAttempt.id),
            func.coalesce(func.avg(TestAttempt.percentage), 0.0),
        )
        .filter(TestAttempt.college_id.isnot(None), TestAttempt.status != "in_progress")
        .group_by(TestAttempt.college_id)
        .all()
    )
    attempt_map = {cid: (int(total), float(avg or 0.0)) for cid, total, avg in attempt_rows}
    return student_map, enroll_map, attempt_map


@router.get("/dashboard", response_model=AdminDashboardStats)
def get_admin_dashboard(
    college_id: Optional[int] = Query(None),
    current_user: User = Depends(require_permission("dashboard.view")),
    db: Session = Depends(get_db),
):
    allowed_cids = resolve_admin_college_scope(current_user, college_id, db)

    college_q = db.query(College.id, College.name, College.code, College.is_active)
    student_q = db.query(User).filter(User.role == "STUDENT")
    course_q = db.query(Course)
    enroll_q = db.query(Enrollment)
    test_q = db.query(Test)
    resume_q = db.query(Resume)
    attempt_q = db.query(TestAttempt).filter(TestAttempt.status != "in_progress")

    if allowed_cids is not None:
        college_q = college_q.filter(College.id.in_(allowed_cids))
        student_q = student_q.filter(User.college_id.in_(allowed_cids))
        course_q = course_q.filter(or_(Course.college_id.in_(allowed_cids), Course.college_id.is_(None)))
        enroll_q = enroll_q.filter(Enrollment.college_id.in_(allowed_cids))
        test_q = test_q.filter(or_(Test.college_id.in_(allowed_cids), Test.college_id.is_(None)))
        resume_q = resume_q.filter(Resume.college_id.in_(allowed_cids))
        attempt_q = attempt_q.filter(TestAttempt.college_id.in_(allowed_cids))

    colleges = college_q.order_by(College.id.asc()).all()
    total_students = student_q.count()
    active_students = student_q.filter(User.is_active.is_(True)).count()
    total_courses = course_q.count()
    published_courses = course_q.filter(Course.is_published.is_(True)).count()
    total_enrollments = enroll_q.count()
    total_tests = test_q.count()
    published_tests = test_q.filter(Test.is_published.is_(True)).count()
    total_resumes = resume_q.count()
    total_test_attempts = attempt_q.count()

    student_map, enroll_map, attempt_map = _fetch_college_aggregates(db)
    breakdown: list[CollegeSummaryStat] = []
    for cid, cname, ccode, cactive in colleges:
        col_students, col_active = student_map.get(cid, (0, 0))
        col_enrollments, col_completed = enroll_map.get(cid, (0, 0))
        col_attempts, avg_score = attempt_map.get(cid, (0, 0.0))

        breakdown.append(
            CollegeSummaryStat(
                college_id=cid,
                college_name=cname,
                college_code=ccode,
                is_active=cactive,
                total_students=col_students,
                active_students=col_active,
                total_enrollments=col_enrollments,
                completed_courses=col_completed,
                total_test_attempts=col_attempts,
                average_test_score=round(avg_score, 1),
            )
        )

    return AdminDashboardStats(
        total_colleges=len(colleges),
        total_students=total_students,
        active_students=active_students,
        total_courses=total_courses,
        published_courses=published_courses,
        total_enrollments=total_enrollments,
        total_tests=total_tests,
        published_tests=published_tests,
        total_resumes=total_resumes,
        total_test_attempts=total_test_attempts,
        college_breakdown=breakdown,
    )


# ---------------- College Management ----------------


@router.get("/colleges", response_model=list[CollegeWithStatsOut])
def admin_list_colleges(
    current_user: User = Depends(require_permission("colleges.view")),
    db: Session = Depends(get_db),
):
    allowed_cids = resolve_admin_college_scope(current_user, None, db)
    q = db.query(
        College.id,
        College.name,
        College.code,
        College.logo_url,
        College.description,
        College.address,
        College.is_active,
        College.created_at,
    )
    if allowed_cids is not None:
        q = q.filter(College.id.in_(allowed_cids))
    colleges = q.order_by(College.id.asc()).all()
    student_map, enroll_map, attempt_map = _fetch_college_aggregates(db)
    results = []
    for cid, cname, ccode, clogo, cdesc, caddr, cactive, ccreated in colleges:
        student_count, active_count = student_map.get(cid, (0, 0))
        enrollment_count, _ = enroll_map.get(cid, (0, 0))
        attempt_count, _ = attempt_map.get(cid, (0, 0))
        results.append(
            CollegeWithStatsOut(
                id=cid,
                name=cname,
                code=ccode,
                logo_url=clogo,
                description=cdesc,
                address=caddr,
                is_active=cactive,
                created_at=ccreated,
                student_count=student_count,
                active_student_count=active_count,
                enrollment_count=enrollment_count,
                test_attempt_count=attempt_count,
            )
        )
    return results


@router.post("/colleges", response_model=CollegeOut, status_code=status.HTTP_201_CREATED)
def create_college(
    payload: CollegeCreate,
    request: Request,
    actor: User = Depends(require_permission("colleges.create")),
    db: Session = Depends(get_db),
):
    code = payload.code.strip().upper()
    existing = db.query(College).filter(College.code.ilike(code)).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"College with code '{code}' already exists",
        )
    college = College(
        name=payload.name.strip(),
        code=code,
        logo_url=payload.logo_url,
        description=payload.description,
        address=payload.address,
        is_active=payload.is_active,
    )
    db.add(college)
    db.commit()
    db.refresh(college)
    log_audit(
        db,
        action="college.create",
        resource_type="college",
        resource_id=college.id,
        actor=actor,
        college_id=college.id,
        details={"code": code, "name": college.name},
        request=request,
    )
    return college


@router.put("/colleges/{college_id}", response_model=CollegeOut)
def update_college(
    college_id: int,
    payload: CollegeUpdate,
    request: Request,
    actor: User = Depends(require_permission("colleges.update")),
    db: Session = Depends(get_db),
):
    resolve_admin_college_scope(actor, college_id, db)
    college = db.query(College).filter(College.id == college_id).first()
    if not college:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="College not found")

    if payload.code is not None:
        new_code = payload.code.strip().upper()
        conflict = (
            db.query(College).filter(College.code.ilike(new_code), College.id != college_id).first()
        )
        if conflict:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"College code '{new_code}' is already in use",
            )
        college.code = new_code

    if payload.name is not None:
        college.name = payload.name.strip()
    if payload.logo_url is not None:
        college.logo_url = payload.logo_url
    if payload.description is not None:
        college.description = payload.description
    if payload.address is not None:
        college.address = payload.address
    if payload.is_active is not None:
        college.is_active = payload.is_active

    db.commit()
    db.refresh(college)
    log_audit(
        db,
        action="college.update",
        resource_type="college",
        resource_id=college.id,
        actor=actor,
        college_id=college.id,
        request=request,
    )
    return college


@router.post("/colleges/{college_id}/logo", response_model=CollegeOut)
async def upload_college_logo(
    college_id: int,
    file: UploadFile = File(...),
    actor: User = Depends(require_permission("colleges.update")),
    db: Session = Depends(get_db),
):
    resolve_admin_college_scope(actor, college_id, db)
    college = db.query(College).filter(College.id == college_id).first()
    if not college:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="College not found")

    public_url, _ = await storage_service.save_file(
        file, subdir="logos", allowed_extensions={".png", ".jpg", ".jpeg", ".webp", ".svg"}, max_size_mb=5
    )
    college.logo_url = public_url
    db.commit()
    db.refresh(college)
    return college


@router.delete("/colleges/{college_id}")
def delete_college(
    college_id: int,
    request: Request,
    hard_delete: bool = Query(False),
    actor: User = Depends(require_permission("colleges.update")),
    db: Session = Depends(get_db),
):
    resolve_admin_college_scope(actor, college_id, db)
    college = db.query(College).filter(College.id == college_id).first()
    if not college:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="College not found")

    if hard_delete:
        student_count = db.query(User).filter(User.college_id == college_id).count()
        if student_count > 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot permanently delete a college that still has registered students. Deactivate it instead.",
            )
        db.delete(college)
        db.commit()
        log_audit(
            db,
            action="college.delete",
            resource_type="college",
            resource_id=college_id,
            actor=actor,
            request=request,
        )
        return {"message": "College permanently deleted"}

    college.is_active = False
    db.commit()
    log_audit(
        db,
        action="college.deactivate",
        resource_type="college",
        resource_id=college_id,
        actor=actor,
        college_id=college_id,
        request=request,
    )
    return {"message": f"College {college.code} deactivated"}


# ---------------- Student Management ----------------


@router.get("/students", response_model=list[StudentOut])
def list_students(
    college_id: Optional[int] = Query(None),
    search: Optional[str] = Query(None),
    is_active: Optional[bool] = Query(None),
    current_user: User = Depends(require_permission("students.view")),
    db: Session = Depends(get_db),
):
    allowed_cids = resolve_admin_college_scope(current_user, college_id, db)
    query = db.query(User).filter(User.role == "STUDENT")
    if allowed_cids is not None:
        query = query.filter(User.college_id.in_(allowed_cids))
    if is_active is not None:
        query = query.filter(User.is_active == is_active)
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                User.full_name.ilike(pattern),
                User.email.ilike(pattern),
                User.college_roll_id.ilike(pattern),
                User.department.ilike(pattern),
            )
        )
    students = query.order_by(User.id.desc()).all()
    return [_serialize_student(s) for s in students]


@router.post("/students", response_model=StudentOut, status_code=status.HTTP_201_CREATED)
def create_student(
    payload: StudentCreate,
    request: Request,
    actor: User = Depends(require_permission("students.create")),
    db: Session = Depends(get_db),
):
    resolve_admin_college_scope(actor, payload.college_id, db)
    college = db.query(College).filter(College.id == payload.college_id).first()
    if not college:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected college not found")

    email = payload.email.strip().lower()
    if db.query(User).filter(User.email.ilike(email)).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered")

    roll_id = payload.college_roll_id.strip().upper()
    if (
        db.query(User)
        .filter(User.college_id == payload.college_id, User.college_roll_id.ilike(roll_id))
        .first()
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"College Roll ID '{roll_id}' already exists in {college.code}",
        )

    student = User(
        college_id=payload.college_id,
        email=email,
        college_roll_id=roll_id,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role="STUDENT",
        phone=payload.phone,
        department=payload.department,
        year_of_study=payload.year_of_study,
        is_active=payload.is_active,
    )
    db.add(student)
    db.commit()
    db.refresh(student)
    log_audit(
        db,
        action="student.create",
        resource_type="user",
        resource_id=student.id,
        actor=actor,
        college_id=student.college_id,
        details={"email": email, "roll_id": roll_id},
        request=request,
    )
    return _serialize_student(student)


@router.put("/students/{student_id}", response_model=StudentOut)
def update_student(
    student_id: int,
    payload: StudentUpdate,
    request: Request,
    actor: User = Depends(require_permission("students.update")),
    db: Session = Depends(get_db),
):
    student = db.query(User).filter(User.id == student_id, User.role == "STUDENT").first()
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    resolve_admin_college_scope(actor, student.college_id, db)

    target_college_id = payload.college_id if payload.college_id is not None else student.college_id
    if payload.college_id is not None:
        resolve_admin_college_scope(actor, payload.college_id, db)
        college = db.query(College).filter(College.id == payload.college_id).first()
        if not college:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="College not found")
        student.college_id = payload.college_id

    if payload.email is not None:
        new_email = payload.email.strip().lower()
        if db.query(User).filter(User.email.ilike(new_email), User.id != student_id).first():
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already in use")
        student.email = new_email

    if payload.college_roll_id is not None:
        new_roll = payload.college_roll_id.strip().upper()
        if (
            db.query(User)
            .filter(
                User.college_id == target_college_id,
                User.college_roll_id.ilike(new_roll),
                User.id != student_id,
            )
            .first()
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"College Roll ID '{new_roll}' already exists in this college",
            )
        student.college_roll_id = new_roll

    if payload.full_name is not None:
        student.full_name = payload.full_name.strip()
    if payload.password is not None:
        student.password_hash = hash_password(payload.password)
    if payload.phone is not None:
        student.phone = payload.phone
    if payload.department is not None:
        student.department = payload.department
    if payload.year_of_study is not None:
        student.year_of_study = payload.year_of_study
    if payload.is_active is not None:
        student.is_active = payload.is_active

    db.commit()
    db.refresh(student)
    log_audit(
        db,
        action="student.update",
        resource_type="user",
        resource_id=student.id,
        actor=actor,
        college_id=student.college_id,
        request=request,
    )
    return _serialize_student(student)


@router.delete("/students/{student_id}")
def delete_student(
    student_id: int,
    request: Request,
    hard_delete: bool = Query(False),
    actor: User = Depends(require_permission("students.update")),
    db: Session = Depends(get_db),
):
    student = db.query(User).filter(User.id == student_id, User.role == "STUDENT").first()
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    resolve_admin_college_scope(actor, student.college_id, db)

    if hard_delete:
        cid = student.college_id
        db.delete(student)
        db.commit()
        log_audit(
            db,
            action="student.delete",
            resource_type="user",
            resource_id=student_id,
            actor=actor,
            college_id=cid,
            request=request,
        )
        return {"message": "Student account permanently deleted"}

    student.is_active = False
    db.commit()
    log_audit(
        db,
        action="student.deactivate",
        resource_type="user",
        resource_id=student_id,
        actor=actor,
        college_id=student.college_id,
        request=request,
    )
    return {"message": f"Student {student.full_name} deactivated"}


# ---------------- Test Results & Reports ----------------


@router.get("/test-results", response_model=list[TestResultSummaryOut])
def admin_test_results(
    college_id: Optional[int] = Query(None),
    category: Optional[str] = Query(None),
    test_id: Optional[int] = Query(None),
    current_user: User = Depends(require_permission("reports.view")),
    db: Session = Depends(get_db),
):
    allowed_cids = resolve_admin_college_scope(current_user, college_id, db)
    query = (
        db.query(TestAttempt, Test, User, College)
        .join(Test, Test.id == TestAttempt.test_id)
        .join(User, User.id == TestAttempt.student_id)
        .join(College, College.id == TestAttempt.college_id)
        .filter(TestAttempt.status != "in_progress")
    )
    if allowed_cids is not None:
        query = query.filter(TestAttempt.college_id.in_(allowed_cids))
    if category:
        query = query.filter(Test.category == category)
    if test_id is not None:
        query = query.filter(TestAttempt.test_id == test_id)

    rows = query.order_by(TestAttempt.submitted_at.desc()).all()
    return [
        TestResultSummaryOut(
            id=attempt.id,
            test_id=test.id,
            test_title=test.title,
            category=test.category,
            subcategory=test.subcategory,
            student_id=student.id,
            student_name=student.full_name,
            college_code=college.code,
            status=attempt.status,
            started_at=attempt.started_at,
            submitted_at=attempt.submitted_at,
            score=attempt.score,
            total_marks=attempt.total_marks,
            percentage=attempt.percentage,
            passed=attempt.passed,
            correct_count=attempt.correct_count,
            wrong_count=attempt.wrong_count,
            unanswered_count=attempt.unanswered_count,
        )
        for attempt, test, student, college in rows
    ]


@router.get("/reports")
def admin_reports(
    college_id: Optional[int] = Query(None),
    current_user: User = Depends(require_permission("reports.view")),
    db: Session = Depends(get_db),
):
    allowed_cids = resolve_admin_college_scope(current_user, college_id, db)
    categories = ["APTITUDE", "LOGICAL REASONING", "VERBAL ABILITY", "TECHNICAL", "PROGRAMMING"]
    category_performance = []
    for cat in categories:
        q = (
            db.query(TestAttempt)
            .join(Test, Test.id == TestAttempt.test_id)
            .filter(Test.category == cat, TestAttempt.status != "in_progress")
        )
        if allowed_cids is not None:
            q = q.filter(TestAttempt.college_id.in_(allowed_cids))
        attempts = q.all()
        total = len(attempts)
        passed = sum(1 for a in attempts if a.passed)
        avg_pct = round(sum(a.percentage for a in attempts) / total, 1) if total else 0.0
        category_performance.append(
            {
                "category": cat,
                "attempts": total,
                "passed": passed,
                "pass_rate": round((passed / total) * 100, 1) if total else 0.0,
                "average_percentage": avg_pct,
            }
        )

    top_courses = []
    course_q = db.query(Course)
    if allowed_cids is not None:
        course_q = course_q.filter(or_(Course.college_id.in_(allowed_cids), Course.college_id.is_(None)))
    courses = course_q.all()
    for course in courses:
        enr_q = db.query(Enrollment).filter(Enrollment.course_id == course.id)
        if allowed_cids is not None:
            enr_q = enr_q.filter(Enrollment.college_id.in_(allowed_cids))
        enroll_count = enr_q.count()
        completed_count = enr_q.filter(Enrollment.is_completed.is_(True)).count()
        top_courses.append(
            {
                "course_id": course.id,
                "title": course.title,
                "is_published": course.is_published,
                "enrollments": enroll_count,
                "completions": completed_count,
                "completion_rate": round((completed_count / enroll_count) * 100, 1)
                if enroll_count
                else 0.0,
            }
        )
    top_courses.sort(key=lambda c: c["enrollments"], reverse=True)

    return {
        "category_performance": category_performance,
        "course_engagement": top_courses[:10],
    }
