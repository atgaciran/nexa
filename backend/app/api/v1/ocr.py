from typing import Any, Dict
from uuid import UUID
from fastapi import APIRouter, Depends, UploadFile, File

from app.api.deps import get_current_user
from app.schemas.ocr import CVUploadResponse, OCRResultResponse
from app.services.ocr_service import OCRService

router = APIRouter()


@router.post("/upload-cv/{applicant_id}", response_model=CVUploadResponse)
async def upload_and_process_cv(
    applicant_id: UUID,
    file: UploadFile = File(...),
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Any:
    """
    Upload a resume/CV document (PDF or image).
    Executes Baidu Unlimited-OCR parsing pipeline, extracts structured profile
    information (skills, experience, contact), and persists data to PostgreSQL using raw SQL.
    """
    return await OCRService.process_applicant_cv(str(applicant_id), file)


@router.get("/results/{applicant_id}", response_model=OCRResultResponse)
async def get_applicant_ocr_results(
    applicant_id: UUID,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Any:
    """Retrieve the latest OCR text and structured parsed data for an applicant."""
    return await OCRService.get_ocr_result_by_applicant(str(applicant_id))

