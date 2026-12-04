from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field


TEST_CATEGORIES = Literal[
    "APTITUDE",
    "LOGICAL REASONING",
    "VERBAL ABILITY",
    "TECHNICAL",
    "PROGRAMMING",
]


class OptionIn(BaseModel):
    option_label: str = Field(..., min_length=1, max_length=8)
    option_text: str = Field(..., min_length=1)
    is_correct: bool = False


class OptionAdminOut(OptionIn):
    id: int
    model_config = {"from_attributes": True}


class OptionStudentOut(BaseModel):
    id: int
    option_label: str
    option_text: str
    model_config = {"from_attributes": True}


class QuestionCreate(BaseModel):
    test_id: int
    question_text: str = Field(..., min_length=3)
    code_snippet: Optional[str] = None
    question_type: Literal["mcq", "coding_mcq", "output_prediction"] = "mcq"
    marks: int = Field(1, ge=1)
    explanation: Optional[str] = None
    order_index: Optional[int] = None
    options: list[OptionIn] = Field(..., min_length=2, max_length=6)


class QuestionUpdate(BaseModel):
    question_text: Optional[str] = Field(None, min_length=3)
    code_snippet: Optional[str] = None
    question_type: Optional[Literal["mcq", "coding_mcq", "output_prediction"]] = None
    marks: Optional[int] = Field(None, ge=1)
    explanation: Optional[str] = None
    order_index: Optional[int] = Field(None, ge=1)
    options: Optional[list[OptionIn]] = None


class QuestionAdminOut(BaseModel):
    id: int
    test_id: int
    question_text: str
    code_snippet: Optional[str] = None
    question_type: str
    marks: int
    explanation: Optional[str] = None
    order_index: int
    options: list[OptionAdminOut] = []
    model_config = {"from_attributes": True}


class QuestionStudentOut(BaseModel):
    id: int
    question_text: str
    code_snippet: Optional[str] = None
    question_type: str
    marks: int
    order_index: int
    options: list[OptionStudentOut] = []
    model_config = {"from_attributes": True}


class TestCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: Optional[str] = None
    category: TEST_CATEGORIES
    subcategory: Optional[str] = None
    duration_minutes: int = Field(30, ge=1, le=300)
    passing_marks: int = Field(0, ge=0)
    instructions: Optional[str] = None
    is_published: bool = False
    college_id: Optional[int] = None


class TestUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=3, max_length=200)
    description: Optional[str] = None
    category: Optional[TEST_CATEGORIES] = None
    subcategory: Optional[str] = None
    duration_minutes: Optional[int] = Field(None, ge=1, le=300)
    passing_marks: Optional[int] = Field(None, ge=0)
    instructions: Optional[str] = None
    is_published: Optional[bool] = None
    college_id: Optional[int] = None


class TestOut(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    category: str
    subcategory: Optional[str] = None
    duration_minutes: int
    total_marks: int
    passing_marks: int
    instructions: Optional[str] = None
    is_published: bool
    college_id: Optional[int] = None
    college_name: Optional[str] = None
    college_code: Optional[str] = None
    question_count: int = 0
    attempt_count: int = 0
    created_at: datetime
    model_config = {"from_attributes": True}


class SampleTestPresetOut(BaseModel):
    key: str
    title: str
    description: str
    category: str
    subcategory: str
    duration_minutes: int
    question_count: int
    total_marks: int
    already_exists: bool = False


class SampleTestSeedRequest(BaseModel):
    sample_keys: Optional[list[str]] = None
    college_id: Optional[int] = None
    is_published: bool = True
    replace_existing: bool = False


class TestAdminDetailOut(TestOut):
    questions: list[QuestionAdminOut] = []


class TestStudentDetailOut(TestOut):
    questions: list[QuestionStudentOut] = []


class AnswerItemIn(BaseModel):
    question_id: int
    selected_option_id: Optional[int] = None
    is_marked_for_review: bool = False


class SubmitTestRequest(BaseModel):
    attempt_id: int
    answers: list[AnswerItemIn] = []
    auto_submitted: bool = False


class AttemptStartOut(BaseModel):
    attempt_id: int
    test: TestStudentDetailOut
    started_at: datetime
    expires_at: datetime
    saved_answers: list[AnswerItemIn] = []


class QuestionReviewOut(BaseModel):
    question_id: int
    question_text: str
    code_snippet: Optional[str] = None
    question_type: str
    marks: int
    marks_awarded: int
    selected_option_id: Optional[int] = None
    correct_option_id: Optional[int] = None
    is_correct: bool
    is_marked_for_review: bool
    explanation: Optional[str] = None
    options: list[OptionAdminOut] = []


class TestResultSummaryOut(BaseModel):
    id: int
    test_id: int
    test_title: str
    category: str
    subcategory: Optional[str] = None
    student_id: int
    student_name: Optional[str] = None
    college_code: Optional[str] = None
    status: str
    started_at: datetime
    submitted_at: Optional[datetime] = None
    score: int
    total_marks: int
    percentage: float
    passed: bool
    correct_count: int
    wrong_count: int
    unanswered_count: int


class TestResultDetailOut(TestResultSummaryOut):
    questions: list[QuestionReviewOut] = []
