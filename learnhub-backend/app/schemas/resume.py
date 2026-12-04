from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, EmailStr, Field


class LanguageItem(BaseModel):
    language: str = Field(..., min_length=1, max_length=60)
    proficiency: str = "Fluent"


class ReferenceInfo(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None


class ResumeEducationIn(BaseModel):
    institution_name: str = Field(..., min_length=1, max_length=200)
    degree: str = Field(..., min_length=1, max_length=120)
    department: Optional[str] = None
    year_of_passing: Optional[str] = None
    score: Optional[str] = None
    order_index: int = 1


class ResumeEducationOut(ResumeEducationIn):
    id: int
    model_config = {"from_attributes": True}


class ResumeProjectIn(BaseModel):
    title: str = Field(..., min_length=1, max_length=180)
    description: Optional[str] = None
    technologies: Optional[str] = None
    project_link: Optional[str] = None
    order_index: int = 1


class ResumeProjectOut(ResumeProjectIn):
    id: int
    model_config = {"from_attributes": True}


class ResumeSkillIn(BaseModel):
    category: str = "programming_languages"
    skill_name: str = Field(..., min_length=1, max_length=120)
    proficiency: Optional[str] = None
    order_index: int = 1


class ResumeSkillOut(ResumeSkillIn):
    id: int
    model_config = {"from_attributes": True}


class ResumeInternshipIn(BaseModel):
    company_name: str = Field(..., min_length=1, max_length=180)
    role: str = Field(..., min_length=1, max_length=150)
    duration: Optional[str] = None
    description: Optional[str] = None
    order_index: int = 1


class ResumeInternshipOut(ResumeInternshipIn):
    id: int
    model_config = {"from_attributes": True}


class ResumeCertificationIn(BaseModel):
    title: str = Field(..., min_length=1, max_length=180)
    issuer: Optional[str] = None
    issue_date: Optional[str] = None
    credential_url: Optional[str] = None
    order_index: int = 1


class ResumeCertificationOut(ResumeCertificationIn):
    id: int
    model_config = {"from_attributes": True}


class ResumeAchievementIn(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    date: Optional[str] = None
    order_index: int = 1


class ResumeAchievementOut(ResumeAchievementIn):
    id: int
    model_config = {"from_attributes": True}


class ResumePayload(BaseModel):
    title: str = Field("My Resume", min_length=1, max_length=160)
    template_id: Optional[int] = None
    template_name: Literal["classic", "executive"] = "classic"
    full_name: str = Field(..., min_length=1, max_length=150)
    email: EmailStr
    phone: Optional[str] = None
    address: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    photo_url: Optional[str] = None
    career_objective: Optional[str] = None
    languages: list[LanguageItem] = []
    reference_info: Optional[ReferenceInfo] = None
    education: list[ResumeEducationIn] = []
    projects: list[ResumeProjectIn] = []
    skills: list[ResumeSkillIn] = []
    internships: list[ResumeInternshipIn] = []
    certifications: list[ResumeCertificationIn] = []
    achievements: list[ResumeAchievementIn] = []


class ResumeOut(BaseModel):
    id: int
    student_id: int
    college_id: int
    title: str
    template_id: Optional[int] = None
    template_name: str
    full_name: str
    email: EmailStr
    phone: Optional[str] = None
    address: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    photo_url: Optional[str] = None
    career_objective: Optional[str] = None
    languages: list[LanguageItem] = []
    reference_info: Optional[ReferenceInfo] = None
    education: list[ResumeEducationOut] = []
    projects: list[ResumeProjectOut] = []
    skills: list[ResumeSkillOut] = []
    internships: list[ResumeInternshipOut] = []
    certifications: list[ResumeCertificationOut] = []
    achievements: list[ResumeAchievementOut] = []
    completion_percent: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ResumeTemplatePayload(BaseModel):
    role_label: str = Field(..., min_length=1, max_length=160)
    badge: str = Field("General", min_length=1, max_length=100)
    target_audience: Literal["both", "student", "admin"] = "both"
    title: str = Field("Professional Resume", min_length=1, max_length=160)
    template_name: Literal["classic", "executive"] = "classic"
    sample_full_name: str = Field("Sebastian Bennett", min_length=1, max_length=150)
    sample_email: str = Field("hello@reallygreatsite.com", min_length=3, max_length=255)
    sample_phone: Optional[str] = None
    address: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    career_objective: Optional[str] = None
    education: list[ResumeEducationIn] = []
    skills: list[ResumeSkillIn] = []
    projects: list[ResumeProjectIn] = []
    internships: list[ResumeInternshipIn] = []
    certifications: list[ResumeCertificationIn] = []
    achievements: list[ResumeAchievementIn] = []
    languages: list[LanguageItem] = []
    reference_info: Optional[ReferenceInfo] = None
    is_active: bool = True


class ResumeTemplateOut(ResumeTemplatePayload):
    id: int
    slug: str
    usage_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
