from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.data.sample_tests import SAMPLE_TEST_PRESETS
from app.database import get_db
from app.dependencies.auth import require_permission, require_student, resolve_admin_college_scope
from app.models.assessment import Option, Question, StudentAnswer, Test, TestAttempt
from app.models.auth import College, User
from app.models.course import Certificate, Enrollment
from app.models.resume import Resume
from app.schemas.assessment import (
    AnswerItemIn,
    AttemptStartOut,
    OptionAdminOut,
    OptionStudentOut,
    QuestionAdminOut,
    QuestionCreate,
    QuestionReviewOut,
    QuestionStudentOut,
    QuestionUpdate,
    SampleTestPresetOut,
    SampleTestSeedRequest,
    SubmitTestRequest,
    TestAdminDetailOut,
    TestCreate,
    TestOut,
    TestResultDetailOut,
    TestResultSummaryOut,
    TestStudentDetailOut,
    TestUpdate,
)

router = APIRouter(tags=["Assessments & Tests"])


def _serialize_test_out(test: Test, db: Session) -> TestOut:
    question_count = len(test.questions)
    attempt_count = (
        db.query(TestAttempt)
        .filter(TestAttempt.test_id == test.id, TestAttempt.status != "in_progress")
        .count()
    )
    return TestOut(
        id=test.id,
        title=test.title,
        description=test.description,
        category=test.category,
        subcategory=test.subcategory,
        duration_minutes=test.duration_minutes,
        total_marks=test.total_marks,
        passing_marks=test.passing_marks,
        instructions=test.instructions,
        is_published=test.is_published,
        college_id=test.college_id,
        college_name=test.college.name if test.college else None,
        college_code=test.college.code if test.college else None,
        question_count=question_count,
        attempt_count=attempt_count,
        created_at=test.created_at,
    )


def _apply_category_filter(query, category: Optional[str]):
    if not category:
        return query
    categories = [c.strip() for c in category.split(",") if c.strip()]
    if len(categories) == 1:
        return query.filter(Test.category == categories[0])
    if categories:
        return query.filter(Test.category.in_(categories))
    return query


def _recompute_test_marks(db: Session, test_id: int) -> None:
    questions = db.query(Question).filter(Question.test_id == test_id).all()
    total = sum(q.marks for q in questions)
    test = db.query(Test).filter(Test.id == test_id).first()
    if test:
        test.total_marks = total
        if test.passing_marks > total:
            test.passing_marks = max(0, total // 2)
        db.commit()


# ---------------- Admin Test & Question Management ----------------


@router.get("/admin/tests", response_model=list[TestOut])
def admin_list_tests(
    category: Optional[str] = Query(None),
    current_user: User = Depends(require_permission("tests.create")),
    db: Session = Depends(get_db),
):
    allowed_cids = resolve_admin_college_scope(current_user, None, db)
    query = db.query(Test).options(joinedload(Test.questions), joinedload(Test.college))
    if allowed_cids is not None:
        query = query.filter(or_(Test.college_id.in_(allowed_cids), Test.college_id.is_(None)))
    query = _apply_category_filter(query, category)
    tests = query.order_by(Test.created_at.desc()).all()
    return [_serialize_test_out(t, db) for t in tests]


@router.get("/admin/tests/samples", response_model=list[SampleTestPresetOut])
def list_sample_test_presets(
    college_id: Optional[int] = Query(None),
    _: User = Depends(require_permission("tests.create")),
    db: Session = Depends(get_db),
):
    existing_query = db.query(Test.title)
    if college_id is None:
        existing_query = existing_query.filter(Test.college_id.is_(None))
    else:
        existing_query = existing_query.filter(Test.college_id == college_id)
    existing_titles = {row[0].strip().lower() for row in existing_query.all()}

    return [
        SampleTestPresetOut(
            key=preset["key"],
            title=preset["title"],
            description=preset["description"],
            category=preset["category"],
            subcategory=preset["subcategory"],
            duration_minutes=preset["duration_minutes"],
            question_count=len(preset["questions"]),
            total_marks=sum(q["marks"] for q in preset["questions"]),
            already_exists=preset["title"].strip().lower() in existing_titles,
        )
        for preset in SAMPLE_TEST_PRESETS
    ]


@router.post("/admin/tests/samples", response_model=list[TestOut], status_code=status.HTTP_201_CREATED)
def seed_sample_tests(
    payload: SampleTestSeedRequest,
    admin: User = Depends(require_permission("tests.create")),
    db: Session = Depends(get_db),
):
    if payload.college_id is not None:
        resolve_admin_college_scope(admin, payload.college_id, db)
    if payload.college_id is not None:
        college = db.query(College).filter(College.id == payload.college_id).first()
        if not college:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target college not found")

    selected_keys = set(payload.sample_keys or [])
    presets = (
        [p for p in SAMPLE_TEST_PRESETS if p["key"] in selected_keys]
        if selected_keys
        else SAMPLE_TEST_PRESETS
    )
    if not presets:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No valid sample test presets selected")

    created_or_updated: list[Test] = []
    for preset in presets:
        existing_query = db.query(Test).filter(Test.title == preset["title"])
        if payload.college_id is None:
            existing_query = existing_query.filter(Test.college_id.is_(None))
        else:
            existing_query = existing_query.filter(Test.college_id == payload.college_id)
        existing = existing_query.first()

        if existing:
            if not payload.replace_existing:
                continue
            db.delete(existing)
            db.flush()

        total_marks = sum(q["marks"] for q in preset["questions"])
        test = Test(
            title=preset["title"],
            description=preset["description"],
            category=preset["category"],
            subcategory=preset["subcategory"],
            duration_minutes=preset["duration_minutes"],
            total_marks=total_marks,
            passing_marks=preset["passing_marks"],
            instructions=preset["instructions"],
            is_published=payload.is_published,
            created_by=admin.id,
            college_id=payload.college_id,
        )
        db.add(test)
        db.flush()

        for q_idx, qdata in enumerate(preset["questions"], start=1):
            question = Question(
                test_id=test.id,
                question_text=qdata["question_text"],
                code_snippet=qdata["code_snippet"],
                question_type=qdata["question_type"],
                marks=qdata["marks"],
                explanation=qdata["explanation"],
                order_index=q_idx,
            )
            db.add(question)
            db.flush()
            for opt in qdata["options"]:
                db.add(
                    Option(
                        question_id=question.id,
                        option_label=opt["option_label"],
                        option_text=opt["option_text"],
                        is_correct=opt["is_correct"],
                    )
                )
        created_or_updated.append(test)

    db.commit()
    result: list[TestOut] = []
    for t in created_or_updated:
        loaded = (
            db.query(Test)
            .options(joinedload(Test.questions), joinedload(Test.college))
            .filter(Test.id == t.id)
            .first()
        )
        if loaded:
            result.append(_serialize_test_out(loaded, db))
    return result


@router.post("/admin/tests", response_model=TestOut, status_code=status.HTTP_201_CREATED)
def create_test(
    payload: TestCreate,
    admin: User = Depends(require_permission("tests.create")),
    db: Session = Depends(get_db),
):
    if payload.college_id is not None:
        resolve_admin_college_scope(admin, payload.college_id, db)
    elif admin.role == "ADMIN":
        allowed = resolve_admin_college_scope(admin, None, db)
        payload.college_id = allowed[0] if allowed else None
    if payload.college_id is not None:
        college = db.query(College).filter(College.id == payload.college_id).first()
        if not college:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target college not found")

    test = Test(
        title=payload.title.strip(),
        description=payload.description,
        category=payload.category,
        subcategory=payload.subcategory,
        duration_minutes=payload.duration_minutes,
        total_marks=0,
        passing_marks=payload.passing_marks,
        instructions=payload.instructions
        or "Read each question carefully. Select the best option. You can mark questions for review before final submission.",
        is_published=payload.is_published,
        created_by=admin.id,
        college_id=payload.college_id,
    )
    db.add(test)
    db.commit()
    loaded = (
        db.query(Test)
        .options(joinedload(Test.questions), joinedload(Test.college))
        .filter(Test.id == test.id)
        .first()
    )
    return _serialize_test_out(loaded or test, db)


@router.get("/admin/tests/{test_id}", response_model=TestAdminDetailOut)
def admin_get_test_detail(
    test_id: int,
    _: User = Depends(require_permission("tests.create")),
    db: Session = Depends(get_db),
):
    test = (
        db.query(Test)
        .options(joinedload(Test.questions).joinedload(Question.options))
        .filter(Test.id == test_id)
        .first()
    )
    if not test:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test not found")
    base = _serialize_test_out(test, db)
    questions = [
        QuestionAdminOut(
            id=q.id,
            test_id=q.test_id,
            question_text=q.question_text,
            code_snippet=q.code_snippet,
            question_type=q.question_type,
            marks=q.marks,
            explanation=q.explanation,
            order_index=q.order_index,
            options=[OptionAdminOut.model_validate(o) for o in q.options],
        )
        for q in sorted(test.questions, key=lambda x: x.order_index)
    ]
    return TestAdminDetailOut(**base.model_dump(), questions=questions)


@router.put("/admin/tests/{test_id}", response_model=TestOut)
def update_test(
    test_id: int,
    payload: TestUpdate,
    admin: User = Depends(require_permission("tests.create")),
    db: Session = Depends(get_db),
):
    test = (
        db.query(Test)
        .options(joinedload(Test.questions), joinedload(Test.college))
        .filter(Test.id == test_id)
        .first()
    )
    if not test:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test not found")
    updates = payload.model_dump(exclude_unset=True)
    if "college_id" in updates and updates["college_id"] is not None:
        college = db.query(College).filter(College.id == updates["college_id"]).first()
        if not college:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target college not found")
    for field, value in updates.items():
        setattr(test, field, value)
    db.commit()
    loaded = (
        db.query(Test)
        .options(joinedload(Test.questions), joinedload(Test.college))
        .filter(Test.id == test_id)
        .first()
    )
    return _serialize_test_out(loaded or test, db)


@router.delete("/admin/tests/{test_id}")
def delete_test(
    test_id: int,
    _: User = Depends(require_permission("tests.create")),
    db: Session = Depends(get_db),
):
    test = db.query(Test).filter(Test.id == test_id).first()
    if not test:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test not found")
    db.delete(test)
    db.commit()
    return {"message": "Test deleted"}


@router.post("/admin/questions", response_model=QuestionAdminOut, status_code=status.HTTP_201_CREATED)
def create_question(
    payload: QuestionCreate,
    _: User = Depends(require_permission("tests.create")),
    db: Session = Depends(get_db),
):
    test = db.query(Test).filter(Test.id == payload.test_id).first()
    if not test:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test not found")

    if not any(o.is_correct for o in payload.options):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one option must be marked as correct",
        )

    next_order = payload.order_index
    if next_order is None:
        max_order = max((q.order_index for q in test.questions), default=0)
        next_order = max_order + 1

    question = Question(
        test_id=payload.test_id,
        question_text=payload.question_text,
        code_snippet=payload.code_snippet,
        question_type=payload.question_type,
        marks=payload.marks,
        explanation=payload.explanation,
        order_index=next_order,
    )
    for opt in payload.options:
        question.options.append(
            Option(
                option_label=opt.option_label.strip().upper(),
                option_text=opt.option_text,
                is_correct=opt.is_correct,
            )
        )
    db.add(question)
    db.commit()
    db.refresh(question)
    _recompute_test_marks(db, test.id)
    return QuestionAdminOut.model_validate(question)


@router.put("/admin/questions/{question_id}", response_model=QuestionAdminOut)
def update_question(
    question_id: int,
    payload: QuestionUpdate,
    _: User = Depends(require_permission("tests.create")),
    db: Session = Depends(get_db),
):
    question = (
        db.query(Question)
        .options(joinedload(Question.options))
        .filter(Question.id == question_id)
        .first()
    )
    if not question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")

    if payload.question_text is not None:
        question.question_text = payload.question_text
    if payload.code_snippet is not None:
        question.code_snippet = payload.code_snippet
    if payload.question_type is not None:
        question.question_type = payload.question_type
    if payload.marks is not None:
        question.marks = payload.marks
    if payload.explanation is not None:
        question.explanation = payload.explanation
    if payload.order_index is not None:
        question.order_index = payload.order_index

    if payload.options is not None:
        if not any(o.is_correct for o in payload.options):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="At least one option must be marked as correct",
            )
        question.options.clear()
        db.flush()
        for opt in payload.options:
            question.options.append(
                Option(
                    option_label=opt.option_label.strip().upper(),
                    option_text=opt.option_text,
                    is_correct=opt.is_correct,
                )
            )

    db.commit()
    db.refresh(question)
    _recompute_test_marks(db, question.test_id)
    return QuestionAdminOut.model_validate(question)


@router.delete("/admin/questions/{question_id}")
def delete_question(
    question_id: int,
    _: User = Depends(require_permission("tests.create")),
    db: Session = Depends(get_db),
):
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")
    test_id = question.test_id
    db.delete(question)
    db.commit()
    _recompute_test_marks(db, test_id)
    return {"message": "Question deleted"}


# ---------------- Student Tests & Assessment ----------------


@router.get("/tests", response_model=list[TestOut])
def list_available_tests(
    category: Optional[str] = Query(None),
    subcategory: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    student: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    query = (
        db.query(Test)
        .options(joinedload(Test.questions), joinedload(Test.college))
        .filter(
            Test.is_published.is_(True),
            or_(Test.college_id.is_(None), Test.college_id == student.college_id),
        )
    )
    query = _apply_category_filter(query, category)
    if subcategory:
        query = query.filter(Test.subcategory.ilike(f"%{subcategory}%"))
    if search and search.strip():
        p = f"%{search.strip()}%"
        query = query.filter(or_(Test.title.ilike(p), Test.description.ilike(p), Test.subcategory.ilike(p)))
    tests = query.order_by(Test.category.asc(), Test.id.desc()).all()
    return [_serialize_test_out(t, db) for t in tests if len(t.questions) > 0]


@router.get("/tests/{test_id}", response_model=TestOut)
def get_test_info(
    test_id: int,
    student: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    test = (
        db.query(Test)
        .options(joinedload(Test.questions))
        .filter(Test.id == test_id, Test.is_published.is_(True))
        .first()
    )
    if not test:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test not found")
    if test.college_id is not None and test.college_id != student.college_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    return _serialize_test_out(test, db)


def _serialize_student_test_detail(test: Test, db: Session) -> TestStudentDetailOut:
    base = _serialize_test_out(test, db)
    questions = [
        QuestionStudentOut(
            id=q.id,
            question_text=q.question_text,
            code_snippet=q.code_snippet,
            question_type=q.question_type,
            marks=q.marks,
            order_index=q.order_index,
            options=[OptionStudentOut.model_validate(o) for o in q.options],
        )
        for q in sorted(test.questions, key=lambda x: x.order_index)
    ]
    return TestStudentDetailOut(**base.model_dump(), questions=questions)


@router.post("/tests/{test_id}/start", response_model=AttemptStartOut)
def start_test(
    test_id: int,
    student: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    test = (
        db.query(Test)
        .options(joinedload(Test.questions).joinedload(Question.options))
        .filter(Test.id == test_id, Test.is_published.is_(True))
        .first()
    )
    if not test:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test not found")
    if test.college_id is not None and test.college_id != student.college_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    if not test.questions:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Test has no questions yet")

    now = datetime.now(timezone.utc)
    # Resume active attempt if still within timer
    active_attempt = (
        db.query(TestAttempt)
        .filter(
            TestAttempt.test_id == test_id,
            TestAttempt.student_id == student.id,
            TestAttempt.status == "in_progress",
        )
        .order_by(TestAttempt.started_at.desc())
        .first()
    )
    if active_attempt:
        exp = active_attempt.expires_at
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if exp > now:
            saved = [
                AnswerItemIn(
                    question_id=a.question_id,
                    selected_option_id=a.selected_option_id,
                    is_marked_for_review=a.is_marked_for_review,
                )
                for a in active_attempt.answers
            ]
            return AttemptStartOut(
                attempt_id=active_attempt.id,
                test=_serialize_student_test_detail(test, db),
                started_at=active_attempt.started_at,
                expires_at=active_attempt.expires_at,
                saved_answers=saved,
            )

    attempt = TestAttempt(
        test_id=test.id,
        student_id=student.id,
        college_id=student.college_id,
        status="in_progress",
        started_at=now,
        expires_at=now + timedelta(minutes=test.duration_minutes),
        total_marks=test.total_marks,
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)

    return AttemptStartOut(
        attempt_id=attempt.id,
        test=_serialize_student_test_detail(test, db),
        started_at=attempt.started_at,
        expires_at=attempt.expires_at,
        saved_answers=[],
    )


@router.post("/tests/{test_id}/save-answer")
def save_single_answer(
    test_id: int,
    attempt_id: int = Query(...),
    payload: AnswerItemIn = ...,
    student: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    attempt = (
        db.query(TestAttempt)
        .filter(
            TestAttempt.id == attempt_id,
            TestAttempt.test_id == test_id,
            TestAttempt.student_id == student.id,
        )
        .first()
    )
    if not attempt or attempt.status != "in_progress":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Attempt is not active")

    ans = (
        db.query(StudentAnswer)
        .filter(StudentAnswer.attempt_id == attempt.id, StudentAnswer.question_id == payload.question_id)
        .first()
    )
    if not ans:
        ans = StudentAnswer(
            attempt_id=attempt.id,
            question_id=payload.question_id,
            selected_option_id=payload.selected_option_id,
            is_marked_for_review=payload.is_marked_for_review,
        )
        db.add(ans)
    else:
        ans.selected_option_id = payload.selected_option_id
        ans.is_marked_for_review = payload.is_marked_for_review
    db.commit()
    return {"status": "saved"}


def _build_attempt_detail(attempt: TestAttempt, test: Test, student: User, db: Session) -> TestResultDetailOut:
    ans_map = {a.question_id: a for a in attempt.answers}
    question_reviews: list[QuestionReviewOut] = []

    for q in sorted(test.questions, key=lambda x: x.order_index):
        ans = ans_map.get(q.id)
        correct_opt = next((o for o in q.options if o.is_correct), None)
        question_reviews.append(
            QuestionReviewOut(
                question_id=q.id,
                question_text=q.question_text,
                code_snippet=q.code_snippet,
                question_type=q.question_type,
                marks=q.marks,
                marks_awarded=ans.marks_awarded if ans else 0,
                selected_option_id=ans.selected_option_id if ans else None,
                correct_option_id=correct_opt.id if correct_opt else None,
                is_correct=ans.is_correct if ans else False,
                is_marked_for_review=ans.is_marked_for_review if ans else False,
                explanation=q.explanation,
                options=[OptionAdminOut.model_validate(o) for o in q.options],
            )
        )

    return TestResultDetailOut(
        id=attempt.id,
        test_id=test.id,
        test_title=test.title,
        category=test.category,
        subcategory=test.subcategory,
        student_id=student.id,
        student_name=student.full_name,
        college_code=student.college.code if student.college else None,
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
        questions=question_reviews,
    )


@router.post("/tests/{test_id}/submit", response_model=TestResultDetailOut)
def submit_test(
    test_id: int,
    payload: SubmitTestRequest,
    student: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    attempt = (
        db.query(TestAttempt)
        .options(joinedload(TestAttempt.answers))
        .filter(
            TestAttempt.id == payload.attempt_id,
            TestAttempt.test_id == test_id,
            TestAttempt.student_id == student.id,
            TestAttempt.college_id == student.college_id,
        )
        .first()
    )
    if not attempt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test attempt not found")

    test = (
        db.query(Test)
        .options(joinedload(Test.questions).joinedload(Question.options))
        .filter(Test.id == test_id)
        .first()
    )
    if not test:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test not found")

    if attempt.status != "in_progress":
        return _build_attempt_detail(attempt, test, student, db)

    submitted_map = {a.question_id: a for a in payload.answers}
    existing_map = {a.question_id: a for a in attempt.answers}

    total_score = 0
    total_marks = 0
    correct_count = 0
    wrong_count = 0
    unanswered_count = 0

    for q in test.questions:
        total_marks += q.marks
        item = submitted_map.get(q.id)
        selected_id = item.selected_option_id if item else (
            existing_map[q.id].selected_option_id if q.id in existing_map else None
        )
        marked = item.is_marked_for_review if item else (
            existing_map[q.id].is_marked_for_review if q.id in existing_map else False
        )

        correct_option = next((o for o in q.options if o.is_correct), None)
        valid_option_ids = {o.id for o in q.options}
        if selected_id not in valid_option_ids:
            selected_id = None

        is_correct = bool(selected_id and correct_option and selected_id == correct_option.id)
        marks_awarded = q.marks if is_correct else 0

        if selected_id is None:
            unanswered_count += 1
        elif is_correct:
            correct_count += 1
            total_score += marks_awarded
        else:
            wrong_count += 1

        ans = existing_map.get(q.id)
        if not ans:
            ans = StudentAnswer(
                attempt_id=attempt.id,
                question_id=q.id,
                selected_option_id=selected_id,
                is_marked_for_review=marked,
                is_correct=is_correct,
                marks_awarded=marks_awarded,
            )
            db.add(ans)
        else:
            ans.selected_option_id = selected_id
            ans.is_marked_for_review = marked
            ans.is_correct = is_correct
            ans.marks_awarded = marks_awarded

    now = datetime.now(timezone.utc)
    exp = attempt.expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    pct = round((total_score / total_marks) * 100, 1) if total_marks > 0 else 0.0
    attempt.status = "auto_submitted" if (payload.auto_submitted or now > exp) else "submitted"
    attempt.submitted_at = now
    attempt.score = total_score
    attempt.total_marks = total_marks
    attempt.percentage = pct
    attempt.passed = total_score >= test.passing_marks
    attempt.correct_count = correct_count
    attempt.wrong_count = wrong_count
    attempt.unanswered_count = unanswered_count

    db.commit()
    db.refresh(attempt)
    return _build_attempt_detail(attempt, test, student, db)


@router.get("/test-results", response_model=list[TestResultSummaryOut])
def student_test_results(student: User = Depends(require_student), db: Session = Depends(get_db)):
    rows = (
        db.query(TestAttempt, Test)
        .join(Test, Test.id == TestAttempt.test_id)
        .filter(
            TestAttempt.student_id == student.id,
            TestAttempt.college_id == student.college_id,
            TestAttempt.status != "in_progress",
        )
        .order_by(TestAttempt.submitted_at.desc())
        .all()
    )
    return [
        TestResultSummaryOut(
            id=attempt.id,
            test_id=test.id,
            test_title=test.title,
            category=test.category,
            subcategory=test.subcategory,
            student_id=student.id,
            student_name=student.full_name,
            college_code=student.college.code if student.college else None,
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
        for attempt, test in rows
    ]


@router.get("/test-results/{attempt_id}", response_model=TestResultDetailOut)
def get_test_result_detail(
    attempt_id: int,
    student: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    attempt = (
        db.query(TestAttempt)
        .options(joinedload(TestAttempt.answers))
        .filter(
            TestAttempt.id == attempt_id,
            TestAttempt.student_id == student.id,
            TestAttempt.college_id == student.college_id,
        )
        .first()
    )
    if not attempt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test result not found")
    test = (
        db.query(Test)
        .options(joinedload(Test.questions).joinedload(Question.options))
        .filter(Test.id == attempt.test_id)
        .first()
    )
    if not test:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test not found")
    return _build_attempt_detail(attempt, test, student, db)


@router.get("/student/dashboard")
def student_dashboard(student: User = Depends(require_student), db: Session = Depends(get_db)):
    enrollments = (
        db.query(Enrollment)
        .filter(Enrollment.student_id == student.id, Enrollment.college_id == student.college_id)
        .all()
    )
    total_enrolled = len(enrollments)
    completed_courses = sum(1 for e in enrollments if e.is_completed)
    in_progress_courses = total_enrolled - completed_courses
    avg_course_progress = (
        round(sum(e.progress_percent for e in enrollments) / total_enrolled, 1)
        if total_enrolled
        else 0.0
    )

    resumes = (
        db.query(Resume)
        .options(
            joinedload(Resume.education),
            joinedload(Resume.projects),
            joinedload(Resume.skills),
            joinedload(Resume.internships),
            joinedload(Resume.certifications),
            joinedload(Resume.achievements),
        )
        .filter(Resume.student_id == student.id, Resume.college_id == student.college_id)
        .all()
    )
    best_resume_completion = 0
    for r in resumes:
        score = 0
        if r.full_name and r.email and r.phone:
            score += 20
        if r.career_objective and len(r.career_objective.strip()) >= 15:
            score += 15
        if r.education:
            score += 15
        if r.skills:
            score += 15
        if r.projects:
            score += 15
        if r.internships or r.certifications or r.achievements:
            score += 10
        if r.languages:
            score += 10
        best_resume_completion = max(best_resume_completion, min(100, score))

    available_tests = (
        db.query(Test)
        .filter(
            Test.is_published.is_(True),
            or_(Test.college_id.is_(None), Test.college_id == student.college_id),
        )
        .count()
    )

    attempts = (
        db.query(TestAttempt, Test)
        .join(Test, Test.id == TestAttempt.test_id)
        .filter(
            TestAttempt.student_id == student.id,
            TestAttempt.college_id == student.college_id,
            TestAttempt.status != "in_progress",
        )
        .order_by(TestAttempt.submitted_at.desc())
        .all()
    )
    recent_results = [
        {
            "id": a.id,
            "test_id": t.id,
            "test_title": t.title,
            "category": t.category,
            "score": a.score,
            "total_marks": a.total_marks,
            "percentage": a.percentage,
            "passed": a.passed,
            "submitted_at": a.submitted_at,
        }
        for a, t in attempts[:5]
    ]

    certificates_count = (
        db.query(Certificate)
        .filter(Certificate.student_id == student.id, Certificate.college_id == student.college_id)
        .count()
    )

    # Category analytics for student
    categories = ["APTITUDE", "LOGICAL REASONING", "VERBAL ABILITY", "TECHNICAL", "PROGRAMMING"]
    category_analytics = []
    for cat in categories:
        cat_attempts = [a for a, t in attempts if t.category == cat]
        count = len(cat_attempts)
        avg = round(sum(a.percentage for a in cat_attempts) / count, 1) if count else 0.0
        category_analytics.append({"category": cat, "attempts": count, "average_percentage": avg})

    return {
        "student_name": student.full_name,
        "college_name": student.college.name if student.college else "",
        "college_code": student.college.code if student.college else "",
        "total_enrolled_courses": total_enrolled,
        "courses_in_progress": in_progress_courses,
        "completed_courses": completed_courses,
        "average_learning_progress": avg_course_progress,
        "resume_count": len(resumes),
        "resume_completion_percent": best_resume_completion,
        "available_tests": available_tests,
        "tests_taken": len(attempts),
        "certificates_earned": certificates_count,
        "recent_test_results": recent_results,
        "category_analytics": category_analytics,
    }
