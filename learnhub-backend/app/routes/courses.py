import re
import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies.auth import (
    bearer_scheme,
    get_current_user,
    require_admin,
    require_permission,
    require_student,
    resolve_admin_college_scope,
)
from app.models.auth import College, User
from app.models.course import (
    Category,
    Certificate,
    Course,
    Enrollment,
    Lesson,
    LessonProgress,
    Section,
)
from app.schemas.course import (
    CategoryCreate,
    CategoryOut,
    CategoryUpdate,
    CertificateOut,
    CourseCreate,
    CourseDetailOut,
    CourseOut,
    CourseProgressOut,
    CourseUpdate,
    EnrollmentOut,
    LessonCompleteRequest,
    LessonCreate,
    LessonOut,
    LessonUpdate,
    ReorderRequest,
    SectionCreate,
    SectionOut,
    SectionUpdate,
)
from app.services.storage import storage_service
from app.utils.security import decode_access_token

router = APIRouter(tags=["Courses & Learning"])


def _slugify(text: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", text.lower()).strip("-")
    return slug or f"item-{uuid.uuid4().hex[:6]}"


def _optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> Optional[User]:
    if not credentials or not credentials.credentials:
        return None
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = int(payload.get("sub", 0))
        return db.query(User).filter(User.id == user_id, User.is_active.is_(True)).first()
    except Exception:
        return None


def _build_course_out(
    course: Course, db: Session, student_id: Optional[int] = None
) -> CourseOut:
    section_count = len(course.sections)
    lesson_count = sum(len(s.lessons) for s in course.sections)
    enrollment_count = db.query(Enrollment).filter(Enrollment.course_id == course.id).count()

    is_enrolled = False
    progress_percent = 0.0
    is_completed = False
    if student_id is not None:
        enrollment = (
            db.query(Enrollment)
            .filter(Enrollment.course_id == course.id, Enrollment.student_id == student_id)
            .first()
        )
        if enrollment:
            is_enrolled = True
            progress_percent = enrollment.progress_percent
            is_completed = enrollment.is_completed

    return CourseOut(
        id=course.id,
        title=course.title,
        slug=course.slug,
        subtitle=course.subtitle,
        description=course.description,
        learning_objectives=course.learning_objectives or [],
        instructor_name=course.instructor_name,
        instructor_bio=course.instructor_bio,
        thumbnail_url=course.thumbnail_url,
        preview_video_url=course.preview_video_url,
        category_id=course.category_id,
        category_name=course.category.name if course.category else None,
        college_id=course.college_id,
        level=course.level,
        duration_minutes=course.duration_minutes,
        is_published=course.is_published,
        section_count=section_count,
        lesson_count=lesson_count,
        enrollment_count=enrollment_count,
        is_enrolled=is_enrolled,
        progress_percent=progress_percent,
        is_completed=is_completed,
        created_at=course.created_at,
    )


def _recompute_course_progress(db: Session, student_id: int, course_id: int, college_id: int) -> CourseProgressOut:
    lessons = (
        db.query(Lesson)
        .join(Section, Section.id == Lesson.section_id)
        .filter(Section.course_id == course_id)
        .all()
    )
    total_lessons = len(lessons)
    lesson_ids = {l.id for l in lessons}

    progress_rows = (
        db.query(LessonProgress)
        .filter(
            LessonProgress.student_id == student_id,
            LessonProgress.course_id == course_id,
            LessonProgress.is_completed.is_(True),
        )
        .all()
    )
    completed_ids = [r.lesson_id for r in progress_rows if r.lesson_id in lesson_ids]
    completed_count = len(completed_ids)
    pct = round((completed_count / total_lessons) * 100, 1) if total_lessons > 0 else 0.0
    is_completed = total_lessons > 0 and completed_count >= total_lessons

    enrollment = (
        db.query(Enrollment)
        .filter(Enrollment.student_id == student_id, Enrollment.course_id == course_id)
        .first()
    )
    cert_code: Optional[str] = None
    if enrollment:
        enrollment.progress_percent = pct
        enrollment.is_completed = is_completed
        if is_completed and not enrollment.completed_at:
            enrollment.completed_at = datetime.now(timezone.utc)
        elif not is_completed:
            enrollment.completed_at = None

    if is_completed:
        cert = (
            db.query(Certificate)
            .filter(Certificate.student_id == student_id, Certificate.course_id == course_id)
            .first()
        )
        if not cert:
            cert = Certificate(
                certificate_code=f"LH-{course_id:03d}-{student_id:04d}-{uuid.uuid4().hex[:6].upper()}",
                student_id=student_id,
                course_id=course_id,
                college_id=college_id,
            )
            db.add(cert)
            db.flush()
        cert_code = cert.certificate_code
    else:
        cert = (
            db.query(Certificate)
            .filter(Certificate.student_id == student_id, Certificate.course_id == course_id)
            .first()
        )
        if cert:
            cert_code = cert.certificate_code

    db.commit()
    return CourseProgressOut(
        course_id=course_id,
        total_lessons=total_lessons,
        completed_lessons=completed_count,
        progress_percent=pct,
        is_completed=is_completed,
        last_lesson_id=enrollment.last_lesson_id if enrollment else None,
        completed_lesson_ids=completed_ids,
        certificate_code=cert_code,
    )


# ---------------- Categories ----------------


@router.get("/categories", response_model=list[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    cats = db.query(Category).order_by(Category.name.asc()).all()
    return [
        CategoryOut(
            id=c.id,
            name=c.name,
            slug=c.slug,
            description=c.description,
            icon=c.icon,
            course_count=len(c.courses),
            created_at=c.created_at,
        )
        for c in cats
    ]


@router.post("/admin/categories", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: CategoryCreate,
    _: User = Depends(require_permission("courses.create")),
    db: Session = Depends(get_db),
):
    name = payload.name.strip()
    if db.query(Category).filter(Category.name.ilike(name)).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Category already exists")
    cat = Category(
        name=name,
        slug=_slugify(name),
        description=payload.description,
        icon=payload.icon,
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return CategoryOut(
        id=cat.id,
        name=cat.name,
        slug=cat.slug,
        description=cat.description,
        icon=cat.icon,
        course_count=0,
        created_at=cat.created_at,
    )


@router.put("/admin/categories/{category_id}", response_model=CategoryOut)
def update_category(
    category_id: int,
    payload: CategoryUpdate,
    _: User = Depends(require_permission("courses.update")),
    db: Session = Depends(get_db),
):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
    if payload.name is not None:
        cat.name = payload.name.strip()
        cat.slug = _slugify(cat.name)
    if payload.description is not None:
        cat.description = payload.description
    if payload.icon is not None:
        cat.icon = payload.icon
    db.commit()
    db.refresh(cat)
    return CategoryOut(
        id=cat.id,
        name=cat.name,
        slug=cat.slug,
        description=cat.description,
        icon=cat.icon,
        course_count=len(cat.courses),
        created_at=cat.created_at,
    )


@router.delete("/admin/categories/{category_id}")
def delete_category(
    category_id: int,
    _: User = Depends(require_permission("courses.update")),
    db: Session = Depends(get_db),
):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
    db.delete(cat)
    db.commit()
    return {"message": "Category deleted"}


# ---------------- Courses ----------------


@router.get("/courses", response_model=list[CourseOut])
def list_published_courses(
    search: Optional[str] = Query(None),
    category_id: Optional[int] = Query(None),
    level: Optional[str] = Query(None),
    current_user: Optional[User] = Depends(_optional_user),
    db: Session = Depends(get_db),
):
    query = (
        db.query(Course)
        .options(joinedload(Course.sections).joinedload(Section.lessons), joinedload(Course.category))
        .filter(Course.is_published.is_(True))
    )
    if current_user and current_user.role == "STUDENT":
        query = query.filter(
            or_(Course.college_id.is_(None), Course.college_id == current_user.college_id)
        )
    if category_id is not None:
        query = query.filter(Course.category_id == category_id)
    if level:
        query = query.filter(Course.level.ilike(level))
    if search and search.strip():
        p = f"%{search.strip()}%"
        query = query.filter(
            or_(Course.title.ilike(p), Course.subtitle.ilike(p), Course.instructor_name.ilike(p))
        )
    courses = query.order_by(Course.created_at.desc()).all()
    student_id = current_user.id if current_user and current_user.role == "STUDENT" else None
    return [_build_course_out(c, db, student_id) for c in courses]


@router.get("/admin/courses", response_model=list[CourseOut])
def admin_list_courses(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    allowed_cids = resolve_admin_college_scope(current_user, None, db)
    q = db.query(Course).options(
        joinedload(Course.sections).joinedload(Section.lessons), joinedload(Course.category)
    )
    if allowed_cids is not None:
        q = q.filter(or_(Course.college_id.in_(allowed_cids), Course.college_id.is_(None)))
    courses = q.order_by(Course.created_at.desc()).all()
    return [_build_course_out(c, db) for c in courses]


@router.get("/courses/{course_id}", response_model=CourseDetailOut)
def get_course_detail(
    course_id: int,
    current_user: Optional[User] = Depends(_optional_user),
    db: Session = Depends(get_db),
):
    course = (
        db.query(Course)
        .options(joinedload(Course.sections).joinedload(Section.lessons), joinedload(Course.category))
        .filter(Course.id == course_id)
        .first()
    )
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    is_admin = current_user is not None and current_user.role in ("SUPER_ADMIN", "ADMIN")
    if not course.is_published and not is_admin:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    if (
        current_user
        and current_user.role == "STUDENT"
        and course.college_id is not None
        and course.college_id != current_user.college_id
    ):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    student_id = current_user.id if current_user and current_user.role == "STUDENT" else None
    base = _build_course_out(course, db, student_id)

    enrollment = None
    progress_map: dict[int, LessonProgress] = {}
    if student_id is not None:
        enrollment = (
            db.query(Enrollment)
            .filter(Enrollment.course_id == course.id, Enrollment.student_id == student_id)
            .first()
        )
        rows = (
            db.query(LessonProgress)
            .filter(LessonProgress.course_id == course.id, LessonProgress.student_id == student_id)
            .all()
        )
        progress_map = {r.lesson_id: r for r in rows}

    can_access_videos = is_admin or (enrollment is not None)
    sections_out: list[SectionOut] = []
    for sec in sorted(course.sections, key=lambda s: s.order_index):
        lessons_out: list[LessonOut] = []
        for les in sorted(sec.lessons, key=lambda l: l.order_index):
            lp = progress_map.get(les.id)
            lessons_out.append(
                LessonOut(
                    id=les.id,
                    section_id=les.section_id,
                    title=les.title,
                    description=les.description,
                    video_url=les.video_url if (can_access_videos or les.is_preview) else None,
                    video_storage_provider=les.video_storage_provider,
                    material_url=les.material_url if can_access_videos else None,
                    duration_seconds=les.duration_seconds,
                    order_index=les.order_index,
                    is_preview=les.is_preview,
                    is_completed=lp.is_completed if lp else False,
                    watched_seconds=lp.watched_seconds if lp else 0,
                )
            )
        sections_out.append(
            SectionOut(
                id=sec.id,
                course_id=sec.course_id,
                title=sec.title,
                description=sec.description,
                order_index=sec.order_index,
                lessons=lessons_out,
            )
        )

    return CourseDetailOut(
        **base.model_dump(),
        sections=sections_out,
        last_lesson_id=enrollment.last_lesson_id if enrollment else None,
    )


@router.post("/admin/courses", response_model=CourseOut, status_code=status.HTTP_201_CREATED)
def create_course(
    payload: CourseCreate,
    current_user: User = Depends(require_permission("courses.create")),
    db: Session = Depends(get_db),
):
    if payload.college_id is not None:
        resolve_admin_college_scope(current_user, payload.college_id, db)
    elif current_user.role == "ADMIN":
        allowed = resolve_admin_college_scope(current_user, None, db)
        payload.college_id = allowed[0] if allowed else None
    base_slug = _slugify(payload.title)
    slug = base_slug
    if db.query(Course).filter(Course.slug == slug).first():
        slug = f"{base_slug}-{uuid.uuid4().hex[:6]}"

    course = Course(
        title=payload.title.strip(),
        slug=slug,
        subtitle=payload.subtitle,
        description=payload.description,
        learning_objectives=payload.learning_objectives,
        instructor_name=payload.instructor_name.strip(),
        instructor_bio=payload.instructor_bio,
        thumbnail_url=payload.thumbnail_url,
        preview_video_url=payload.preview_video_url,
        category_id=payload.category_id,
        created_by=current_user.id,
        college_id=payload.college_id,
        level=payload.level,
        duration_minutes=payload.duration_minutes,
        is_published=payload.is_published,
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    return _build_course_out(course, db)


@router.put("/admin/courses/{course_id}", response_model=CourseOut)
def update_course(
    course_id: int,
    payload: CourseUpdate,
    current_user: User = Depends(require_permission("courses.update")),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    if course.college_id is not None:
        resolve_admin_college_scope(current_user, course.college_id, db)

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(course, field, value)

    db.commit()
    db.refresh(course)
    return _build_course_out(course, db)


@router.delete("/admin/courses/{course_id}")
def delete_course(
    course_id: int,
    current_user: User = Depends(require_permission("courses.update")),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    if course.college_id is not None:
        resolve_admin_college_scope(current_user, course.college_id, db)
    db.delete(course)
    db.commit()
    return {"message": "Course deleted"}


@router.post("/admin/courses/{course_id}/thumbnail", response_model=CourseOut)
async def upload_course_thumbnail(
    course_id: int,
    file: UploadFile = File(...),
    _: User = Depends(require_permission("courses.update")),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    public_url, _ = await storage_service.save_file(
        file, subdir="thumbnails", allowed_extensions={".png", ".jpg", ".jpeg", ".webp"}, max_size_mb=10
    )
    course.thumbnail_url = public_url
    db.commit()
    db.refresh(course)
    return _build_course_out(course, db)


# ---------------- Sections ----------------


@router.post("/admin/sections", response_model=SectionOut, status_code=status.HTTP_201_CREATED)
def create_section(
    payload: SectionCreate,
    _: User = Depends(require_permission("lessons.create")),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == payload.course_id).first()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    next_order = payload.order_index
    if next_order is None:
        max_order = max((s.order_index for s in course.sections), default=0)
        next_order = max_order + 1

    section = Section(
        course_id=payload.course_id,
        title=payload.title.strip(),
        description=payload.description,
        order_index=next_order,
    )
    db.add(section)
    db.commit()
    db.refresh(section)
    return SectionOut(
        id=section.id,
        course_id=section.course_id,
        title=section.title,
        description=section.description,
        order_index=section.order_index,
        lessons=[],
    )


@router.put("/admin/sections/{section_id}", response_model=SectionOut)
def update_section(
    section_id: int,
    payload: SectionUpdate,
    _: User = Depends(require_permission("lessons.create")),
    db: Session = Depends(get_db),
):
    section = db.query(Section).filter(Section.id == section_id).first()
    if not section:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Section not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(section, field, value)
    db.commit()
    db.refresh(section)
    return section


@router.delete("/admin/sections/{section_id}")
def delete_section(
    section_id: int,
    _: User = Depends(require_permission("lessons.create")),
    db: Session = Depends(get_db),
):
    section = db.query(Section).filter(Section.id == section_id).first()
    if not section:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Section not found")
    db.delete(section)
    db.commit()
    return {"message": "Section deleted"}


@router.put("/admin/courses/{course_id}/sections/reorder")
def reorder_sections(
    course_id: int,
    payload: ReorderRequest,
    _: User = Depends(require_permission("lessons.create")),
    db: Session = Depends(get_db),
):
    sections = db.query(Section).filter(Section.course_id == course_id).all()
    sec_map = {s.id: s for s in sections}
    for idx, sec_id in enumerate(payload.ordered_ids, start=1):
        if sec_id in sec_map:
            sec_map[sec_id].order_index = idx
    db.commit()
    return {"message": "Sections reordered"}


# ---------------- Lessons ----------------


def _sync_course_duration(db: Session, course_id: int) -> None:
    lessons = (
        db.query(Lesson)
        .join(Section, Section.id == Lesson.section_id)
        .filter(Section.course_id == course_id)
        .all()
    )
    total_seconds = sum(l.duration_seconds for l in lessons)
    course = db.query(Course).filter(Course.id == course_id).first()
    if course:
        course.duration_minutes = max(1, round(total_seconds / 60)) if total_seconds > 0 else 0
        db.commit()


@router.post("/admin/lessons", response_model=LessonOut, status_code=status.HTTP_201_CREATED)
def create_lesson(
    payload: LessonCreate,
    _: User = Depends(require_permission("lessons.create")),
    db: Session = Depends(get_db),
):
    section = db.query(Section).filter(Section.id == payload.section_id).first()
    if not section:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Section not found")

    next_order = payload.order_index
    if next_order is None:
        max_order = max((l.order_index for l in section.lessons), default=0)
        next_order = max_order + 1

    lesson = Lesson(
        section_id=payload.section_id,
        title=payload.title.strip(),
        description=payload.description,
        video_url=payload.video_url,
        video_storage_provider=payload.video_storage_provider,
        material_url=payload.material_url,
        duration_seconds=payload.duration_seconds,
        order_index=next_order,
        is_preview=payload.is_preview,
    )
    db.add(lesson)
    db.commit()
    db.refresh(lesson)
    _sync_course_duration(db, section.course_id)
    return lesson


@router.put("/admin/lessons/{lesson_id}", response_model=LessonOut)
def update_lesson(
    lesson_id: int,
    payload: LessonUpdate,
    _: User = Depends(require_permission("lessons.create")),
    db: Session = Depends(get_db),
):
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(lesson, field, value)
    db.commit()
    db.refresh(lesson)
    _sync_course_duration(db, lesson.section.course_id)
    return lesson


@router.delete("/admin/lessons/{lesson_id}")
def delete_lesson(
    lesson_id: int,
    _: User = Depends(require_permission("lessons.create")),
    db: Session = Depends(get_db),
):
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")
    course_id = lesson.section.course_id
    db.delete(lesson)
    db.commit()
    _sync_course_duration(db, course_id)
    return {"message": "Lesson deleted"}


@router.put("/admin/sections/{section_id}/lessons/reorder")
def reorder_lessons(
    section_id: int,
    payload: ReorderRequest,
    _: User = Depends(require_permission("lessons.create")),
    db: Session = Depends(get_db),
):
    lessons = db.query(Lesson).filter(Lesson.section_id == section_id).all()
    les_map = {l.id: l for l in lessons}
    for idx, les_id in enumerate(payload.ordered_ids, start=1):
        if les_id in les_map:
            les_map[les_id].order_index = idx
    db.commit()
    return {"message": "Lessons reordered"}


@router.post("/admin/lessons/{lesson_id}/upload-video", response_model=LessonOut)
async def upload_lesson_video(
    lesson_id: int,
    file: UploadFile = File(...),
    _: User = Depends(require_permission("lessons.create")),
    db: Session = Depends(get_db),
):
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    public_url, provider = await storage_service.save_file(
        file,
        subdir="videos",
        allowed_extensions={".mp4", ".webm", ".ogg", ".mov", ".m4v"},
        max_size_mb=500,
    )
    lesson.video_url = public_url
    lesson.video_storage_provider = provider
    db.commit()
    db.refresh(lesson)
    return lesson


@router.post("/admin/lessons/{lesson_id}/upload-material", response_model=LessonOut)
async def upload_lesson_material(
    lesson_id: int,
    file: UploadFile = File(...),
    _: User = Depends(require_permission("lessons.create")),
    db: Session = Depends(get_db),
):
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    public_url, _ = await storage_service.save_file(
        file,
        subdir="materials",
        allowed_extensions={".pdf", ".txt", ".md", ".zip", ".docx", ".pptx"},
        max_size_mb=50,
    )
    lesson.material_url = public_url
    db.commit()
    db.refresh(lesson)
    return lesson


# ---------------- Enrollments & Student Learning ----------------


@router.post("/courses/{course_id}/enroll", response_model=EnrollmentOut)
def enroll_in_course(
    course_id: int,
    student: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    course = (
        db.query(Course)
        .options(joinedload(Course.sections).joinedload(Section.lessons), joinedload(Course.category))
        .filter(Course.id == course_id, Course.is_published.is_(True))
        .first()
    )
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    if course.college_id is not None and course.college_id != student.college_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Course is not available for your college")

    existing = (
        db.query(Enrollment)
        .filter(Enrollment.student_id == student.id, Enrollment.course_id == course_id)
        .first()
    )
    if existing:
        return EnrollmentOut(
            id=existing.id,
            course_id=existing.course_id,
            course=_build_course_out(course, db, student.id),
            progress_percent=existing.progress_percent,
            is_completed=existing.is_completed,
            last_lesson_id=existing.last_lesson_id,
            enrolled_at=existing.enrolled_at,
            completed_at=existing.completed_at,
        )

    first_lesson_id = None
    sorted_sections = sorted(course.sections, key=lambda s: s.order_index)
    if sorted_sections:
        sorted_lessons = sorted(sorted_sections[0].lessons, key=lambda l: l.order_index)
        if sorted_lessons:
            first_lesson_id = sorted_lessons[0].id

    enrollment = Enrollment(
        student_id=student.id,
        course_id=course_id,
        college_id=student.college_id,
        progress_percent=0.0,
        is_completed=False,
        last_lesson_id=first_lesson_id,
    )
    db.add(enrollment)
    db.commit()
    db.refresh(enrollment)

    return EnrollmentOut(
        id=enrollment.id,
        course_id=enrollment.course_id,
        course=_build_course_out(course, db, student.id),
        progress_percent=enrollment.progress_percent,
        is_completed=enrollment.is_completed,
        last_lesson_id=enrollment.last_lesson_id,
        enrolled_at=enrollment.enrolled_at,
        completed_at=enrollment.completed_at,
    )


@router.get("/my-courses", response_model=list[EnrollmentOut])
def my_courses(student: User = Depends(require_student), db: Session = Depends(get_db)):
    enrollments = (
        db.query(Enrollment)
        .filter(Enrollment.student_id == student.id, Enrollment.college_id == student.college_id)
        .order_by(Enrollment.updated_at.desc())
        .all()
    )
    results = []
    for enr in enrollments:
        course = (
            db.query(Course)
            .options(joinedload(Course.sections).joinedload(Section.lessons), joinedload(Course.category))
            .filter(Course.id == enr.course_id)
            .first()
        )
        if course:
            results.append(
                EnrollmentOut(
                    id=enr.id,
                    course_id=enr.course_id,
                    course=_build_course_out(course, db, student.id),
                    progress_percent=enr.progress_percent,
                    is_completed=enr.is_completed,
                    last_lesson_id=enr.last_lesson_id,
                    enrolled_at=enr.enrolled_at,
                    completed_at=enr.completed_at,
                )
            )
    return results


@router.get("/lessons/{lesson_id}", response_model=LessonOut)
def get_lesson(
    lesson_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    course_id = lesson.section.course_id
    is_completed = False
    watched_seconds = 0

    if current_user.role == "STUDENT":
        enrollment = (
            db.query(Enrollment)
            .filter(Enrollment.student_id == current_user.id, Enrollment.course_id == course_id)
            .first()
        )
        if not enrollment and not lesson.is_preview:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Enroll in the course to access this lesson",
            )
        if enrollment:
            enrollment.last_lesson_id = lesson.id
            db.commit()
        lp = (
            db.query(LessonProgress)
            .filter(LessonProgress.student_id == current_user.id, LessonProgress.lesson_id == lesson.id)
            .first()
        )
        if lp:
            is_completed = lp.is_completed
            watched_seconds = lp.watched_seconds

    return LessonOut(
        id=lesson.id,
        section_id=lesson.section_id,
        title=lesson.title,
        description=lesson.description,
        video_url=lesson.video_url,
        video_storage_provider=lesson.video_storage_provider,
        material_url=lesson.material_url,
        duration_seconds=lesson.duration_seconds,
        order_index=lesson.order_index,
        is_preview=lesson.is_preview,
        is_completed=is_completed,
        watched_seconds=watched_seconds,
    )


@router.post("/lessons/{lesson_id}/complete", response_model=CourseProgressOut)
def mark_lesson_complete(
    lesson_id: int,
    payload: LessonCompleteRequest,
    student: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    course_id = lesson.section.course_id
    enrollment = (
        db.query(Enrollment)
        .filter(Enrollment.student_id == student.id, Enrollment.course_id == course_id)
        .first()
    )
    if not enrollment:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please enroll in this course first",
        )

    lp = (
        db.query(LessonProgress)
        .filter(LessonProgress.student_id == student.id, LessonProgress.lesson_id == lesson.id)
        .first()
    )
    if not lp:
        lp = LessonProgress(
            student_id=student.id,
            lesson_id=lesson.id,
            course_id=course_id,
            is_completed=payload.is_completed,
            watched_seconds=payload.watched_seconds,
            completed_at=datetime.now(timezone.utc) if payload.is_completed else None,
        )
        db.add(lp)
    else:
        lp.is_completed = payload.is_completed
        lp.watched_seconds = max(lp.watched_seconds, payload.watched_seconds)
        lp.completed_at = datetime.now(timezone.utc) if payload.is_completed else None

    enrollment.last_lesson_id = lesson.id
    db.commit()
    return _recompute_course_progress(db, student.id, course_id, student.college_id)


@router.get("/courses/{course_id}/progress", response_model=CourseProgressOut)
def get_course_progress(
    course_id: int,
    student: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    enrollment = (
        db.query(Enrollment)
        .filter(Enrollment.student_id == student.id, Enrollment.course_id == course_id)
        .first()
    )
    if not enrollment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not enrolled in this course")
    return _recompute_course_progress(db, student.id, course_id, student.college_id)


@router.get("/certificates", response_model=list[CertificateOut])
def list_my_certificates(student: User = Depends(require_student), db: Session = Depends(get_db)):
    rows = (
        db.query(Certificate, Course, College)
        .join(Course, Course.id == Certificate.course_id)
        .join(College, College.id == Certificate.college_id)
        .filter(Certificate.student_id == student.id, Certificate.college_id == student.college_id)
        .order_by(Certificate.issued_at.desc())
        .all()
    )
    return [
        CertificateOut(
            id=cert.id,
            certificate_code=cert.certificate_code,
            course_id=course.id,
            course_title=course.title,
            instructor_name=course.instructor_name,
            student_name=student.full_name,
            college_name=college.name,
            issued_at=cert.issued_at,
        )
        for cert, course, college in rows
    ]
