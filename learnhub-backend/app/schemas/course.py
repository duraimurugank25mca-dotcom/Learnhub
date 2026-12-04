from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    description: Optional[str] = None
    icon: Optional[str] = None


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=120)
    description: Optional[str] = None
    icon: Optional[str] = None


class CategoryOut(BaseModel):
    id: int
    name: str
    slug: str
    description: Optional[str] = None
    icon: Optional[str] = None
    course_count: int = 0
    created_at: datetime

    model_config = {"from_attributes": True}


class LessonCreate(BaseModel):
    section_id: int
    title: str = Field(..., min_length=2, max_length=200)
    description: Optional[str] = None
    video_url: Optional[str] = None
    video_storage_provider: str = "local"
    material_url: Optional[str] = None
    duration_seconds: int = Field(0, ge=0)
    order_index: Optional[int] = None
    is_preview: bool = False


class LessonUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=200)
    description: Optional[str] = None
    video_url: Optional[str] = None
    video_storage_provider: Optional[str] = None
    material_url: Optional[str] = None
    duration_seconds: Optional[int] = Field(None, ge=0)
    order_index: Optional[int] = Field(None, ge=1)
    is_preview: Optional[bool] = None


class LessonOut(BaseModel):
    id: int
    section_id: int
    title: str
    description: Optional[str] = None
    video_url: Optional[str] = None
    video_storage_provider: str
    material_url: Optional[str] = None
    duration_seconds: int
    order_index: int
    is_preview: bool
    is_completed: bool = False
    watched_seconds: int = 0

    model_config = {"from_attributes": True}


class SectionCreate(BaseModel):
    course_id: int
    title: str = Field(..., min_length=2, max_length=200)
    description: Optional[str] = None
    order_index: Optional[int] = None


class SectionUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=200)
    description: Optional[str] = None
    order_index: Optional[int] = Field(None, ge=1)


class SectionOut(BaseModel):
    id: int
    course_id: int
    title: str
    description: Optional[str] = None
    order_index: int
    lessons: list[LessonOut] = []

    model_config = {"from_attributes": True}


class CourseCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=220)
    subtitle: Optional[str] = Field(None, max_length=350)
    description: Optional[str] = None
    learning_objectives: list[str] = []
    instructor_name: str = Field(..., min_length=2, max_length=150)
    instructor_bio: Optional[str] = None
    thumbnail_url: Optional[str] = None
    preview_video_url: Optional[str] = None
    category_id: Optional[int] = None
    college_id: Optional[int] = None
    level: str = "Beginner"
    duration_minutes: int = Field(0, ge=0)
    is_published: bool = False


class CourseUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=3, max_length=220)
    subtitle: Optional[str] = Field(None, max_length=350)
    description: Optional[str] = None
    learning_objectives: Optional[list[str]] = None
    instructor_name: Optional[str] = Field(None, min_length=2, max_length=150)
    instructor_bio: Optional[str] = None
    thumbnail_url: Optional[str] = None
    preview_video_url: Optional[str] = None
    category_id: Optional[int] = None
    college_id: Optional[int] = None
    level: Optional[str] = None
    duration_minutes: Optional[int] = Field(None, ge=0)
    is_published: Optional[bool] = None


class CourseOut(BaseModel):
    id: int
    title: str
    slug: str
    subtitle: Optional[str] = None
    description: Optional[str] = None
    learning_objectives: list[str] = []
    instructor_name: str
    instructor_bio: Optional[str] = None
    thumbnail_url: Optional[str] = None
    preview_video_url: Optional[str] = None
    category_id: Optional[int] = None
    category_name: Optional[str] = None
    college_id: Optional[int] = None
    level: str
    duration_minutes: int
    is_published: bool
    section_count: int = 0
    lesson_count: int = 0
    enrollment_count: int = 0
    is_enrolled: bool = False
    progress_percent: float = 0.0
    is_completed: bool = False
    created_at: datetime

    model_config = {"from_attributes": True}


class CourseDetailOut(CourseOut):
    sections: list[SectionOut] = []
    last_lesson_id: Optional[int] = None


class ReorderRequest(BaseModel):
    ordered_ids: list[int]


class LessonCompleteRequest(BaseModel):
    is_completed: bool = True
    watched_seconds: int = 0


class CourseProgressOut(BaseModel):
    course_id: int
    total_lessons: int
    completed_lessons: int
    progress_percent: float
    is_completed: bool
    last_lesson_id: Optional[int] = None
    completed_lesson_ids: list[int] = []
    certificate_code: Optional[str] = None


class EnrollmentOut(BaseModel):
    id: int
    course_id: int
    course: CourseOut
    progress_percent: float
    is_completed: bool
    last_lesson_id: Optional[int] = None
    enrolled_at: datetime
    completed_at: Optional[datetime] = None


class CertificateOut(BaseModel):
    id: int
    certificate_code: str
    course_id: int
    course_title: str
    instructor_name: str
    student_name: str
    college_name: str
    issued_at: datetime
