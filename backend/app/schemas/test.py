from datetime import datetime
from typing import Dict, List, Literal, Optional
from uuid import UUID

from pydantic import Field
from app.schemas.auth import ApiModel

ExamType = Literal["KARAKTER", "TEKNIK", "INGILIZCE"]
AssignmentStatus = Literal["BEKLIYOR", "DEVAM_EDIYOR", "TAMAMLANDI"]


class ExamQuestionCreate(ApiModel):
    question_text: str = Field(min_length=1)
    options: List[str] = Field(min_length=2)
    correct_option_index: int = Field(ge=0)
    points: int = Field(default=10, gt=0)
    sort_order: int = 0


class ExamQuestionResponse(ApiModel):
    id: UUID
    question_text: str
    options: List[str]
    points: int = 10
    sort_order: int = 0


class ExamCreate(ApiModel):
    title: str = Field(min_length=1, max_length=200)
    type: ExamType
    description: Optional[str] = None
    duration_minutes: int = Field(default=30, gt=0)
    passing_score: int = Field(default=60, ge=0, le=100)
    questions: List[ExamQuestionCreate] = Field(default_factory=list)


class ExamUpdate(ApiModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    type: Optional[ExamType] = None
    description: Optional[str] = None
    duration_minutes: Optional[int] = Field(default=None, gt=0)
    passing_score: Optional[int] = Field(default=None, ge=0, le=100)
    questions: Optional[List[ExamQuestionCreate]] = None


class ExamResponse(ApiModel):
    id: UUID
    title: str
    type: ExamType
    description: Optional[str] = None
    duration_minutes: int
    question_count: int = 0
    passing_score: int
    created_at: Optional[datetime] = None


class ExamAssignmentCreate(ApiModel):
    exam_id: UUID
    applicant_id: UUID


class ExamQuestionDetailResponse(ExamQuestionResponse):
    correct_option_index: int


class ExamDetailResponse(ExamResponse):
    questions: List[ExamQuestionDetailResponse] = Field(default_factory=list)


class ExamAssignmentResponse(ApiModel):
    id: UUID
    exam_id: UUID
    exam_title: str
    exam_type: ExamType
    question_count: Optional[int] = None
    applicant_id: UUID
    applicant_name: str
    status: AssignmentStatus
    score: Optional[float] = None
    assigned_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None


class ExamSolveResponse(ApiModel):
    assignment_id: UUID
    started_at: Optional[datetime] = None
    remaining_seconds: Optional[int] = None
    exam: ExamResponse
    questions: List[ExamQuestionResponse]


class ExamSubmission(ApiModel):
    answers: Dict[UUID, int]


class ExamReviewQuestion(ApiModel):
    id: UUID
    question_text: str
    options: List[str]
    correct_option_index: int
    selected_option_index: Optional[int] = None
    is_correct: bool = False
    points: int = 10
    sort_order: int = 0


class ExamReviewResponse(ApiModel):
    assignment_id: UUID
    exam_id: UUID
    exam_title: str
    exam_type: ExamType
    applicant_id: UUID
    applicant_name: str
    status: AssignmentStatus
    score: Optional[float] = None
    completed_at: Optional[datetime] = None
    correct_count: int = 0
    wrong_count: int = 0
    total_questions: int = 0
    questions: List[ExamReviewQuestion] = Field(default_factory=list)
