from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, EmailStr


class ApplicantBase(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone: Optional[str] = None
    location: Optional[str] = None
    applied_position: Optional[str] = None


class ApplicantCreate(ApplicantBase):
    status: Optional[str] = "applied"
    cv_file_path: Optional[str] = None


class ApplicantUpdateStatus(BaseModel):
    status: str


class ApplicantResponse(ApplicantBase):
    id: int
    status: str
    cv_file_path: Optional[str] = None
    extracted_skills: Optional[List[str]] = None
    experience_years: Optional[float] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    ocr_id: Optional[int] = None
    assigned_tests_count: Optional[int] = 0
    scheduled_interviews_count: Optional[int] = 0

    class Config:
        from_attributes = True

