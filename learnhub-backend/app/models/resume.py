from typing import Optional

from sqlalchemy import JSON, Boolean, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.base import TimestampMixin


class Resume(TimestampMixin, Base):
    __tablename__ = "resumes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    student_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    college_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(160), default="My Resume", nullable=False)
    template_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("resume_templates.id", ondelete="SET NULL"), nullable=True, index=True
    )
    template_name: Mapped[str] = mapped_column(String(32), default="classic", nullable=False)

    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    phone: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    address: Mapped[Optional[str]] = mapped_column(String(350), nullable=True)
    linkedin_url: Mapped[Optional[str]] = mapped_column(String(350), nullable=True)
    github_url: Mapped[Optional[str]] = mapped_column(String(350), nullable=True)
    portfolio_url: Mapped[Optional[str]] = mapped_column(String(350), nullable=True)
    photo_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    career_objective: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    languages: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    reference_info: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)

    education: Mapped[list["ResumeEducation"]] = relationship(
        "ResumeEducation",
        back_populates="resume",
        cascade="all, delete-orphan",
        order_by="ResumeEducation.order_index",
    )
    projects: Mapped[list["ResumeProject"]] = relationship(
        "ResumeProject",
        back_populates="resume",
        cascade="all, delete-orphan",
        order_by="ResumeProject.order_index",
    )
    skills: Mapped[list["ResumeSkill"]] = relationship(
        "ResumeSkill",
        back_populates="resume",
        cascade="all, delete-orphan",
        order_by="ResumeSkill.order_index",
    )
    internships: Mapped[list["ResumeInternship"]] = relationship(
        "ResumeInternship",
        back_populates="resume",
        cascade="all, delete-orphan",
        order_by="ResumeInternship.order_index",
    )
    certifications: Mapped[list["ResumeCertification"]] = relationship(
        "ResumeCertification",
        back_populates="resume",
        cascade="all, delete-orphan",
        order_by="ResumeCertification.order_index",
    )
    achievements: Mapped[list["ResumeAchievement"]] = relationship(
        "ResumeAchievement",
        back_populates="resume",
        cascade="all, delete-orphan",
        order_by="ResumeAchievement.order_index",
    )


class ResumeEducation(TimestampMixin, Base):
    __tablename__ = "resume_education"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    resume_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    institution_name: Mapped[str] = mapped_column(String(200), nullable=False)
    degree: Mapped[str] = mapped_column(String(120), nullable=False)
    department: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    year_of_passing: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    score: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    order_index: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    resume: Mapped["Resume"] = relationship("Resume", back_populates="education")


class ResumeProject(TimestampMixin, Base):
    __tablename__ = "resume_projects"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    resume_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    technologies: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    project_link: Mapped[Optional[str]] = mapped_column(String(350), nullable=True)
    order_index: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    resume: Mapped["Resume"] = relationship("Resume", back_populates="projects")


class ResumeSkill(TimestampMixin, Base):
    __tablename__ = "resume_skills"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    resume_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    category: Mapped[str] = mapped_column(String(64), default="programming_languages", nullable=False)
    skill_name: Mapped[str] = mapped_column(String(120), nullable=False)
    proficiency: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    order_index: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    resume: Mapped["Resume"] = relationship("Resume", back_populates="skills")


class ResumeInternship(TimestampMixin, Base):
    __tablename__ = "resume_internships"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    resume_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    company_name: Mapped[str] = mapped_column(String(180), nullable=False)
    role: Mapped[str] = mapped_column(String(150), nullable=False)
    duration: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    order_index: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    resume: Mapped["Resume"] = relationship("Resume", back_populates="internships")


class ResumeCertification(TimestampMixin, Base):
    __tablename__ = "resume_certifications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    resume_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    issuer: Mapped[Optional[str]] = mapped_column(String(180), nullable=True)
    issue_date: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    credential_url: Mapped[Optional[str]] = mapped_column(String(350), nullable=True)
    order_index: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    resume: Mapped["Resume"] = relationship("Resume", back_populates="certifications")


class ResumeAchievement(TimestampMixin, Base):
    __tablename__ = "resume_achievements"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    resume_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    date: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    order_index: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    resume: Mapped["Resume"] = relationship("Resume", back_populates="achievements")


class ResumeTemplate(TimestampMixin, Base):
    __tablename__ = "resume_templates"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    role_label: Mapped[str] = mapped_column(String(160), nullable=False)
    slug: Mapped[str] = mapped_column(String(180), unique=True, nullable=False, index=True)
    badge: Mapped[str] = mapped_column(String(100), default="General", nullable=False)
    target_audience: Mapped[str] = mapped_column(String(24), default="both", nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(160), default="Professional Resume", nullable=False)
    template_name: Mapped[str] = mapped_column(String(32), default="executive", nullable=False)

    sample_full_name: Mapped[str] = mapped_column(String(150), default="Priya Dharshini", nullable=False)
    sample_email: Mapped[str] = mapped_column(String(255), default="candidate@learnhub.edu", nullable=False)
    sample_phone: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    address: Mapped[Optional[str]] = mapped_column(String(350), nullable=True)
    linkedin_url: Mapped[Optional[str]] = mapped_column(String(350), nullable=True)
    github_url: Mapped[Optional[str]] = mapped_column(String(350), nullable=True)
    portfolio_url: Mapped[Optional[str]] = mapped_column(String(350), nullable=True)
    career_objective: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    education: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    skills: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    projects: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    internships: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    certifications: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    achievements: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    languages: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    reference_info: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)

    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_by: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
