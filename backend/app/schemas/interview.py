from datetime import date, datetime, time
from typing import Literal, Optional
from uuid import UUID

from pydantic import Field
from app.schemas.auth import ApiModel

InterviewStatus = Literal["PLANLANDI", "TAMAMLANDI", "IPTAL"]


class InterviewCreate(ApiModel):
    applicant_id: UUID
    interviewer_id: Optional[UUID] = None
    interviewer_name: Optional[str] = None
    interviewer_role: Optional[Literal["ADMIN", "TEKNIK_SORUMLU"]] = None
    scheduled_date: date
    scheduled_time: time
    meeting_link: str = Field(min_length=1)
    notes: Optional[str] = None


class InterviewUpdateStatus(ApiModel):
    status: InterviewStatus
    notes: Optional[str] = None


class InterviewResponse(ApiModel):
    id: UUID
    applicant_id: UUID
    applicant_name: str
    applicant_email: Optional[str] = None
    interviewer_id: Optional[UUID] = None
    interviewer_name: str
    interviewer_role: Literal["ADMIN", "TEKNIK_SORUMLU"]
    scheduled_date: date
    scheduled_time: time
    meeting_link: str
    status: InterviewStatus
    notes: Optional[str] = None
    created_at: Optional[datetime] = None


class InterviewTokenResponse(ApiModel):
    token: str
    server_url: str
    room_name: str
    participant_name: str
    is_moderator: bool = False


class InterviewRecordingResponse(ApiModel):
    id: UUID
    interview_id: UUID
    recorded_by_id: Optional[UUID] = None
    recorded_by_name: str
    file_name: str
    mime_type: str = "video/webm"
    file_size_bytes: int = 0
    duration_seconds: Optional[int] = None
    created_at: Optional[datetime] = None
