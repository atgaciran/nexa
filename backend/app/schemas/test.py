from typing import Optional
from datetime import datetime
from pydantic import BaseModel


class TestBase(BaseModel):
    title: str
    test_type: str = "Technical Assessment"
    test_url: Optional[str] = None
    max_score: float = 100.0


class TestCreate(TestBase):
    applicant_id: int


class TestUpdateScore(BaseModel):
    score: float
    status: str = "graded"
    feedback: Optional[str] = None


class TestResponse(TestBase):
    id: int
    applicant_id: int
    assigned_by: Optional[int] = None
    assigned_by_name: Optional[str] = None
    status: str
    score: Optional[float] = None
    feedback: Optional[str] = None
    assigned_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

