from datetime import datetime
from typing import Literal, Optional
from uuid import UUID

from pydantic import Field
from app.schemas.auth import ApiModel


class CriteriaCreate(ApiModel):
    title: str = Field(min_length=1, max_length=150)
    category: Literal["TEKNIK", "GENEL", "ILETISIM"] = "TEKNIK"
    max_score: int = Field(default=100, gt=0)
    description: Optional[str] = None


class CriteriaResponse(CriteriaCreate):
    id: UUID
    created_at: Optional[datetime] = None


class CriteriaUpdate(ApiModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=150)
    category: Optional[Literal["TEKNIK", "GENEL", "ILETISIM"]] = None
    max_score: Optional[int] = Field(default=None, gt=0)
    description: Optional[str] = None


class EvaluationCreate(ApiModel):
    applicant_id: UUID
    criteria_id: Optional[UUID] = None
    criteria_title: str = Field(min_length=1, max_length=150)
    score: int = Field(ge=0)
    max_score: int = Field(default=100, gt=0)
    comment: Optional[str] = None


class EvaluationResponse(EvaluationCreate):
    id: UUID
    evaluator_id: Optional[UUID] = None
    evaluator_name: str
    evaluator_role: Literal["ADMIN", "TEKNIK_SORUMLU"]
    created_at: Optional[datetime] = None
