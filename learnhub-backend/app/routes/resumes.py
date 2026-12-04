import re
import uuid

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies.auth import get_current_user, require_admin, require_student
from app.models.auth import User
from app.models.resume import (
    Resume,
    ResumeAchievement,
    ResumeCertification,
    ResumeEducation,
    ResumeInternship,
    ResumeProject,
    ResumeSkill,
    ResumeTemplate,
)
from app.schemas.resume import (
    LanguageItem,
    ReferenceInfo,
    ResumeOut,
    ResumePayload,
    ResumeTemplateOut,
    ResumeTemplatePayload,
)
from app.services.pdf_service import generate_resume_pdf, generate_template_pdf

router = APIRouter(tags=["Resume Builder"])


def _compute_completion(resume: Resume) -> int:
    score = 0
    if resume.full_name and resume.email and resume.phone:
        score += 20
    if resume.career_objective and len(resume.career_objective.strip()) >= 15:
        score += 15
    if resume.education:
        score += 15
    if resume.skills:
        score += 15
    if resume.projects:
        score += 15
    if resume.internships or resume.certifications or resume.achievements:
        score += 10
    if resume.languages:
        score += 10
    return min(100, score)


def _serialize_resume(resume: Resume) -> ResumeOut:
    langs = [
        LanguageItem(**item) if isinstance(item, dict) else LanguageItem(language=str(item))
        for item in (resume.languages or [])
    ]
    ref_raw = resume.reference_info if isinstance(resume.reference_info, dict) else {}
    ref_obj = ReferenceInfo(**ref_raw) if any(ref_raw.values()) else None
    return ResumeOut(
        id=resume.id,
        student_id=resume.student_id,
        college_id=resume.college_id,
        title=resume.title,
        template_id=resume.template_id,
        template_name=resume.template_name if resume.template_name in ("classic", "executive") else "classic",
        full_name=resume.full_name,
        email=resume.email,
        phone=resume.phone,
        address=resume.address,
        linkedin_url=resume.linkedin_url,
        github_url=resume.github_url,
        portfolio_url=resume.portfolio_url,
        photo_url=resume.photo_url,
        career_objective=resume.career_objective,
        languages=langs,
        reference_info=ref_obj,
        education=resume.education,
        projects=resume.projects,
        skills=resume.skills,
        internships=resume.internships,
        certifications=resume.certifications,
        achievements=resume.achievements,
        completion_percent=_compute_completion(resume),
        created_at=resume.created_at,
        updated_at=resume.updated_at,
    )


def _apply_resume_children(resume: Resume, payload: ResumePayload, db: Session) -> None:
    resume.education.clear()
    resume.projects.clear()
    resume.skills.clear()
    resume.internships.clear()
    resume.certifications.clear()
    resume.achievements.clear()
    db.flush()

    for idx, item in enumerate(payload.education, start=1):
        resume.education.append(
            ResumeEducation(
                institution_name=item.institution_name,
                degree=item.degree,
                department=item.department,
                year_of_passing=item.year_of_passing,
                score=item.score,
                order_index=item.order_index or idx,
            )
        )
    for idx, item in enumerate(payload.projects, start=1):
        resume.projects.append(
            ResumeProject(
                title=item.title,
                description=item.description,
                technologies=item.technologies,
                project_link=item.project_link,
                order_index=item.order_index or idx,
            )
        )
    for idx, item in enumerate(payload.skills, start=1):
        resume.skills.append(
            ResumeSkill(
                category=item.category,
                skill_name=item.skill_name,
                proficiency=item.proficiency,
                order_index=item.order_index or idx,
            )
        )
    for idx, item in enumerate(payload.internships, start=1):
        resume.internships.append(
            ResumeInternship(
                company_name=item.company_name,
                role=item.role,
                duration=item.duration,
                description=item.description,
                order_index=item.order_index or idx,
            )
        )
    for idx, item in enumerate(payload.certifications, start=1):
        resume.certifications.append(
            ResumeCertification(
                title=item.title,
                issuer=item.issuer,
                issue_date=item.issue_date,
                credential_url=item.credential_url,
                order_index=item.order_index or idx,
            )
        )
    for idx, item in enumerate(payload.achievements, start=1):
        resume.achievements.append(
            ResumeAchievement(
                title=item.title,
                description=item.description,
                date=item.date,
                order_index=item.order_index or idx,
            )
        )


def _get_owned_resume(resume_id: int, student: User, db: Session) -> Resume:
    resume = (
        db.query(Resume)
        .options(
            joinedload(Resume.education),
            joinedload(Resume.projects),
            joinedload(Resume.skills),
            joinedload(Resume.internships),
            joinedload(Resume.certifications),
            joinedload(Resume.achievements),
        )
        .filter(Resume.id == resume_id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found")
    if resume.student_id != student.id or resume.college_id != student.college_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    return resume


@router.get("/resumes", response_model=list[ResumeOut])
def list_resumes(student: User = Depends(require_student), db: Session = Depends(get_db)):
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
        .order_by(Resume.updated_at.desc())
        .all()
    )
    return [_serialize_resume(r) for r in resumes]


@router.post("/resumes", response_model=ResumeOut, status_code=status.HTTP_201_CREATED)
def create_resume(
    payload: ResumePayload,
    student: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    template_id = payload.template_id
    template_name = payload.template_name
    if template_id is not None:
        tpl = db.query(ResumeTemplate).filter(ResumeTemplate.id == template_id).first()
        if not tpl:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected template not found")
        template_name = tpl.template_name if tpl.template_name in ("classic", "executive") else "classic"

    resume = Resume(
        student_id=student.id,
        college_id=student.college_id,
        title=payload.title.strip(),
        template_id=template_id,
        template_name=template_name,
        full_name=payload.full_name.strip(),
        email=str(payload.email),
        phone=payload.phone,
        address=payload.address,
        linkedin_url=payload.linkedin_url,
        github_url=payload.github_url,
        portfolio_url=payload.portfolio_url,
        photo_url=payload.photo_url,
        career_objective=payload.career_objective,
        languages=[item.model_dump() for item in payload.languages],
        reference_info=payload.reference_info.model_dump() if payload.reference_info else {},
    )
    db.add(resume)
    db.flush()
    _apply_resume_children(resume, payload, db)
    db.commit()
    db.refresh(resume)
    return _serialize_resume(_get_owned_resume(resume.id, student, db))


@router.get("/resumes/{resume_id}", response_model=ResumeOut)
def get_resume(
    resume_id: int,
    student: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    resume = _get_owned_resume(resume_id, student, db)
    return _serialize_resume(resume)


@router.put("/resumes/{resume_id}", response_model=ResumeOut)
def update_resume(
    resume_id: int,
    payload: ResumePayload,
    student: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    resume = _get_owned_resume(resume_id, student, db)
    template_id = payload.template_id
    template_name = payload.template_name
    if template_id is not None:
        tpl = db.query(ResumeTemplate).filter(ResumeTemplate.id == template_id).first()
        if not tpl:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected template not found")
        template_name = tpl.template_name if tpl.template_name in ("classic", "executive") else "classic"

    resume.title = payload.title.strip()
    resume.template_id = template_id
    resume.template_name = template_name
    resume.full_name = payload.full_name.strip()
    resume.email = str(payload.email)
    resume.phone = payload.phone
    resume.address = payload.address
    resume.linkedin_url = payload.linkedin_url
    resume.github_url = payload.github_url
    resume.portfolio_url = payload.portfolio_url
    resume.photo_url = payload.photo_url
    resume.career_objective = payload.career_objective
    resume.languages = [item.model_dump() for item in payload.languages]
    resume.reference_info = payload.reference_info.model_dump() if payload.reference_info else {}

    _apply_resume_children(resume, payload, db)
    db.commit()
    return _serialize_resume(_get_owned_resume(resume.id, student, db))


@router.delete("/resumes/{resume_id}")
def delete_resume(
    resume_id: int,
    student: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    resume = _get_owned_resume(resume_id, student, db)
    db.delete(resume)
    db.commit()
    return {"message": "Resume deleted"}


@router.get("/resumes/{resume_id}/pdf")
def download_resume_pdf(
    resume_id: int,
    student: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    resume = _get_owned_resume(resume_id, student, db)
    pdf_bytes = generate_resume_pdf(resume)
    safe_filename = "".join(c if c.isalnum() or c in "-_" else "_" for c in resume.title).strip("_") or "resume"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{safe_filename}.pdf"'},
    )


# ---------------- Resume Templates (Super Admin + Student/Admin) ----------------


def _template_slug(text: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "template"
    return f"{base}-{uuid.uuid4().hex[:5]}"


def _serialize_template(tpl: ResumeTemplate, usage_count: int = 0) -> ResumeTemplateOut:
    ref_raw = tpl.reference_info if isinstance(tpl.reference_info, dict) else {}
    ref_obj = ReferenceInfo(**ref_raw) if any(ref_raw.values()) else None
    return ResumeTemplateOut(
        id=tpl.id,
        slug=tpl.slug,
        role_label=tpl.role_label,
        badge=tpl.badge,
        target_audience=tpl.target_audience,
        title=tpl.title,
        template_name=tpl.template_name if tpl.template_name in ("classic", "executive") else "classic",
        sample_full_name=tpl.sample_full_name,
        sample_email=tpl.sample_email,
        sample_phone=tpl.sample_phone,
        address=tpl.address,
        linkedin_url=tpl.linkedin_url,
        github_url=tpl.github_url,
        portfolio_url=tpl.portfolio_url,
        career_objective=tpl.career_objective,
        education=tpl.education or [],
        skills=tpl.skills or [],
        projects=tpl.projects or [],
        internships=tpl.internships or [],
        certifications=tpl.certifications or [],
        achievements=tpl.achievements or [],
        languages=tpl.languages or [],
        reference_info=ref_obj,
        is_active=tpl.is_active,
        usage_count=usage_count,
        created_at=tpl.created_at,
        updated_at=tpl.updated_at,
    )


def _template_usage_map(db: Session) -> dict[int, int]:
    rows = (
        db.query(Resume.template_id, func.count(Resume.id))
        .filter(Resume.template_id.isnot(None))
        .group_by(Resume.template_id)
        .all()
    )
    return {tpl_id: count for tpl_id, count in rows}


@router.get("/resume-templates", response_model=list[ResumeTemplateOut])
def list_active_resume_templates(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(ResumeTemplate).filter(ResumeTemplate.is_active.is_(True))
    if current_user.role == "STUDENT":
        query = query.filter(ResumeTemplate.target_audience.in_(["student", "both"]))
    else:
        query = query.filter(ResumeTemplate.target_audience.in_(["admin", "both"]))
    templates = query.order_by(ResumeTemplate.id.asc()).all()
    usage_map = _template_usage_map(db)
    return [_serialize_template(t, usage_map.get(t.id, 0)) for t in templates]


@router.get("/resume-templates/{template_id}/pdf")
def download_template_pdf(
    template_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tpl = db.query(ResumeTemplate).filter(ResumeTemplate.id == template_id).first()
    if not tpl or (not tpl.is_active and current_user.role not in ("SUPER_ADMIN", "ADMIN")):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume template not found")
    pdf_bytes = generate_template_pdf(tpl)
    safe_name = "".join(c if c.isalnum() or c in "-_" else "_" for c in tpl.role_label).strip("_") or "template"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}_sample.pdf"'},
    )


@router.get("/admin/resume-templates", response_model=list[ResumeTemplateOut])
def admin_list_resume_templates(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    templates = db.query(ResumeTemplate).order_by(ResumeTemplate.id.asc()).all()
    usage_map = _template_usage_map(db)
    return [_serialize_template(t, usage_map.get(t.id, 0)) for t in templates]


@router.post("/admin/resume-templates", response_model=ResumeTemplateOut, status_code=status.HTTP_201_CREATED)
def admin_create_resume_template(
    payload: ResumeTemplatePayload,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    tpl = ResumeTemplate(
        role_label=payload.role_label.strip(),
        slug=_template_slug(payload.role_label),
        badge=payload.badge.strip(),
        target_audience=payload.target_audience,
        title=payload.title.strip(),
        template_name=payload.template_name,
        sample_full_name=payload.sample_full_name.strip(),
        sample_email=payload.sample_email.strip(),
        sample_phone=payload.sample_phone,
        address=payload.address,
        linkedin_url=payload.linkedin_url,
        github_url=payload.github_url,
        portfolio_url=payload.portfolio_url,
        career_objective=payload.career_objective,
        education=[item.model_dump() for item in payload.education],
        skills=[item.model_dump() for item in payload.skills],
        projects=[item.model_dump() for item in payload.projects],
        internships=[item.model_dump() for item in payload.internships],
        certifications=[item.model_dump() for item in payload.certifications],
        achievements=[item.model_dump() for item in payload.achievements],
        languages=[item.model_dump() for item in payload.languages],
        reference_info=payload.reference_info.model_dump() if payload.reference_info else {},
        is_active=payload.is_active,
        created_by=admin.id,
    )
    db.add(tpl)
    db.commit()
    db.refresh(tpl)
    return _serialize_template(tpl, 0)


@router.put("/admin/resume-templates/{template_id}", response_model=ResumeTemplateOut)
def admin_update_resume_template(
    template_id: int,
    payload: ResumeTemplatePayload,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    tpl = db.query(ResumeTemplate).filter(ResumeTemplate.id == template_id).first()
    if not tpl:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume template not found")

    tpl.role_label = payload.role_label.strip()
    tpl.badge = payload.badge.strip()
    tpl.target_audience = payload.target_audience
    tpl.title = payload.title.strip()
    tpl.template_name = payload.template_name
    tpl.sample_full_name = payload.sample_full_name.strip()
    tpl.sample_email = payload.sample_email.strip()
    tpl.sample_phone = payload.sample_phone
    tpl.address = payload.address
    tpl.linkedin_url = payload.linkedin_url
    tpl.github_url = payload.github_url
    tpl.portfolio_url = payload.portfolio_url
    tpl.career_objective = payload.career_objective
    tpl.education = [item.model_dump() for item in payload.education]
    tpl.skills = [item.model_dump() for item in payload.skills]
    tpl.projects = [item.model_dump() for item in payload.projects]
    tpl.internships = [item.model_dump() for item in payload.internships]
    tpl.certifications = [item.model_dump() for item in payload.certifications]
    tpl.achievements = [item.model_dump() for item in payload.achievements]
    tpl.languages = [item.model_dump() for item in payload.languages]
    tpl.reference_info = payload.reference_info.model_dump() if payload.reference_info else {}
    tpl.is_active = payload.is_active

    db.commit()
    db.refresh(tpl)
    usage_map = _template_usage_map(db)
    return _serialize_template(tpl, usage_map.get(tpl.id, 0))


@router.delete("/admin/resume-templates/{template_id}")
def admin_delete_resume_template(
    template_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    tpl = db.query(ResumeTemplate).filter(ResumeTemplate.id == template_id).first()
    if not tpl:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume template not found")
    db.delete(tpl)
    db.commit()
    return {"message": "Resume template deleted"}
