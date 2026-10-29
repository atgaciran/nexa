from typing import Optional
from datetime import datetime
from pydantic import BaseModel


class InterviewBase(BaseModel):
    title: str
    scheduled_at: datetime
    meeting_link: Optional[str] = None
    notes: Optional[str] = None


class InterviewCreate(InterviewBase):
    applicant_id: int
    interviewer_id: Optional[int] = None


class InterviewUpdate(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None
    rating: Optional[int] = None


class InterviewResponse(InterviewBase):
    id: int
    applicant_id: int
    applicant_name: Optional[str] = None
    applied_position: Optional[str] = None
    interviewer_id: Optional[int] = None
    interviewer_name: Optional[str] = None
    status: str
    rating: Optional[int] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

