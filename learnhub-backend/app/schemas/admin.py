from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class StudentCreate(BaseModel):
    college_id: int
    email: EmailStr
    college_roll_id: str = Field(..., min_length=2, max_length=64)
    full_name: str = Field(..., min_length=2, max_length=150)
    password: str = Field(..., min_length=6, max_length=128)
    phone: Optional[str] = Field(None, max_length=32)
    department: Optional[str] = Field(None, max_length=120)
    year_of_study: Optional[str] = Field(None, max_length=32)
    is_active: bool = True


class StudentUpdate(BaseModel):
    college_id: Optional[int] = None
    email: Optional[EmailStr] = None
    college_roll_id: Optional[str] = Field(None, min_length=2, max_length=64)
    full_name: Optional[str] = Field(None, min_length=2, max_length=150)
    password: Optional[str] = Field(None, min_length=6, max_length=128)
    phone: Optional[str] = Field(None, max_length=32)
    department: Optional[str] = Field(None, max_length=120)
    year_of_study: Optional[str] = Field(None, max_length=32)
    is_active: Optional[bool] = None


class StudentOut(BaseModel):
    id: int
    college_id: Optional[int] = None
    college_name: Optional[str] = None
    college_code: Optional[str] = None
    email: EmailStr
    college_roll_id: Optional[str] = None
    full_name: str
    role: str
    phone: Optional[str] = None
    department: Optional[str] = None
    year_of_study: Optional[str] = None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class CollegeSummaryStat(BaseModel):
    college_id: int
    college_name: str
    college_code: str
    is_active: bool
    total_students: int
    active_students: int
    total_enrollments: int
    completed_courses: int
    total_test_attempts: int
    average_test_score: float


class AdminDashboardStats(BaseModel):
    total_colleges: int
    total_students: int
    active_students: int
    total_courses: int
    published_courses: int
    total_enrollments: int
    total_tests: int
    published_tests: int
    total_resumes: int
    total_test_attempts: int
    college_breakdown: list[CollegeSummaryStat]


class PermissionOut(BaseModel):
    id: int
    code: str
    name: str
    module: str
    description: Optional[str] = None
    model_config = {"from_attributes": True}


class AdminCollegeBrief(BaseModel):
    id: int
    name: str
    code: str
    model_config = {"from_attributes": True}


class AdminAccountCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    phone: Optional[str] = Field(None, max_length=32)
    password: Optional[str] = Field(None, min_length=6, max_length=128)
    college_ids: list[int] = []
    permission_codes: list[str] = []
    is_active: bool = True


class AdminAccountUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=150)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, max_length=32)
    is_active: Optional[bool] = None


class AdminAssignCollegesRequest(BaseModel):
    college_ids: list[int]


class AdminAssignPermissionsRequest(BaseModel):
    permission_codes: list[str]


class AdminAccountOut(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    phone: Optional[str] = None
    role: str
    is_active: bool
    must_change_password: bool = False
    last_login_at: Optional[datetime] = None
    created_at: datetime
    assigned_colleges: list[AdminCollegeBrief] = []
    permissions: list[str] = []
    temporary_password: Optional[str] = None


class AuditLogOut(BaseModel):
    id: int
    actor_id: Optional[int] = None
    actor_email: Optional[str] = None
    actor_role: Optional[str] = None
    action: str
    resource_type: str
    resource_id: Optional[str] = None
    college_id: Optional[int] = None
    details: Optional[dict] = None
    ip_address: Optional[str] = None
    created_at: datetime
    model_config = {"from_attributes": True}


class UserSessionOut(BaseModel):
    id: int
    user_id: int
    token_jti: str
    role: str
    college_id: Optional[int] = None
    is_revoked: bool
    expires_at: datetime
    revoked_at: Optional[datetime] = None
    ip_address: Optional[str] = None
    created_at: datetime
    model_config = {"from_attributes": True}
