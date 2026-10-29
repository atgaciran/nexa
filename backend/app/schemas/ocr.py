from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel


class ParsedCVData(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    skills: List[str] = []
    experience_years: Optional[float] = None
    education: List[str] = []
    work_history: List[str] = []
    raw_markdown: Optional[str] = None


class OCRResultResponse(BaseModel):
    id: int
    applicant_id: int
    raw_text: str
    parsed_data: Dict[str, Any]
    page_count: int
    model_version: str
    processing_time_sec: Optional[float] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class CVUploadResponse(BaseModel):
    applicant_id: int
    file_path: str
    ocr_result: OCRResultResponse
    updated_applicant: Dict[str, Any]

