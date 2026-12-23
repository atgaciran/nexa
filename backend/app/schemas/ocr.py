from datetime import datetime
from typing import Any, Dict, Optional
from uuid import UUID

from app.schemas.auth import ApiModel


class OCRResultResponse(ApiModel):
    id: UUID
    applicant_id: UUID
    raw_text: str
    parsed_data: Dict[str, Any]
    page_count: int
    model_version: str
    processing_time_sec: Optional[float] = None
    created_at: Optional[datetime] = None


class CVUploadResponse(ApiModel):
    applicant_id: UUID
    file_path: str
    ocr_result: Optional[OCRResultResponse] = None
    updated_applicant: Dict[str, Any]
