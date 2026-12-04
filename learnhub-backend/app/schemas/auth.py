from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, EmailStr, Field


class CollegeOut(BaseModel):
    id: int
    name: str
    code: str
    logo_url: Optional[str] = None
    description: Optional[str] = None
    address: Optional[str] = None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class CollegeCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    code: str = Field(..., min_length=2, max_length=32)
    logo_url: Optional[str] = None
    description: Optional[str] = None
    address: Optional[str] = None
    is_active: bool = True


class CollegeUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=200)
    code: Optional[str] = Field(None, min_length=2, max_length=32)
    logo_url: Optional[str] = None
    description: Optional[str] = None
    address: Optional[str] = None
    is_active: Optional[bool] = None


class CollegeWithStatsOut(CollegeOut):
    student_count: int = 0
    active_student_count: int = 0
    enrollment_count: int = 0
    test_attempt_count: int = 0


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=2, description="Email address or College Roll ID")
    password: str = Field(..., min_length=4)
    college_id: Optional[int] = None
    login_type: Literal["superadmin", "admin", "student"]
    remember_me: bool = False


class ForgotPasswordRequest(BaseModel):
    identifier: str = Field(..., min_length=2)
    college_id: Optional[int] = None
    login_type: Literal["superadmin", "admin", "student"]


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=8)
    new_password: str = Field(..., min_length=6, max_length=128)


class UserOut(BaseModel):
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
    avatar_url: Optional[str] = None
    is_active: bool
    must_change_password: bool = False
    last_login_at: Optional[datetime] = None
    permissions: list[str] = []
    assigned_colleges: list[CollegeOut] = []
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
    selected_college: Optional[CollegeOut] = None


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=150)
    phone: Optional[str] = Field(None, max_length=32)
    department: Optional[str] = Field(None, max_length=120)
    year_of_study: Optional[str] = Field(None, max_length=32)


class PasswordChangeRequest(BaseModel):
    current_password: str = Field(..., min_length=4)
    new_password: str = Field(..., min_length=6, max_length=128)


class FirstLoginPasswordRequest(BaseModel):
    new_password: str = Field(..., min_length=6, max_length=128)
