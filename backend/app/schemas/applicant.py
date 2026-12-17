from datetime import datetime
from typing import List, Literal, Optional
from uuid import UUID

from pydantic import EmailStr, Field
from app.schemas.auth import ApiModel

ApplicantStatus = Literal["YENI_BASVURU", "ON_GORUSME", "SINAV_ASAMASINDA", "MULAKAT_ASAMASINDA", "KABUL_EDILDI", "REDDEDILDI"]


class EvaluationItem(ApiModel):
    id: UUID
    criteria_title: str
    score: int
    max_score: int
    evaluator_name: str
    evaluator_role: Literal["ADMIN", "TEKNIK_SORUMLU"]
    comment: Optional[str] = None
    created_at: Optional[datetime] = None


class ApplicantBase(ApiModel):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    phone: str = Field(min_length=1, max_length=30)
    address: Optional[str] = None
    applied_position: str = Field(min_length=1, max_length=150)


class ApplicantCreate(ApplicantBase):
    status: ApplicantStatus = "YENI_BASVURU"


class ApplicantUpdate(ApiModel):
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(default=None, min_length=1, max_length=30)
    address: Optional[str] = None
    applied_position: Optional[str] = Field(default=None, min_length=1, max_length=150)


class ApplicantUpdateStatus(ApiModel):
    status: ApplicantStatus


class PreInterviewNotesUpdate(ApiModel):
    pre_interview_notes: Optional[str] = None


class ApplicantResponse(ApplicantBase):
    id: UUID
    status: ApplicantStatus
    pre_interview_notes: Optional[str] = None
    evaluations: List[EvaluationItem] = Field(default_factory=list)
    overall_score: Optional[float] = None
    kvkk_approved: bool = False
    kvkk_approved_at: Optional[datetime] = None
    assigned_exams_count: int = 0
    completed_exams_count: int = 0
    cv_file_path: Optional[str] = None
    ocr_raw_text: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ApplicantCommentCreate(ApiModel):
    comment: str = Field(min_length=1, max_length=2000)


class ApplicantCommentResponse(ApiModel):
    id: UUID
    applicant_id: UUID
    author_id: Optional[UUID] = None
    author_name: str
    author_role: Literal["ADMIN", "TEKNIK_SORUMLU"]
    comment: str
    created_at: Optional[datetime] = None
