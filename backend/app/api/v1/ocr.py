from typing import Any, Dict
from uuid import UUID
from pathlib import Path
from fastapi import APIRouter, BackgroundTasks, Depends, UploadFile, File, HTTPException
from fastapi.responses import FileResponse

from app.api.deps import get_current_user
from app.core.config import settings
from app.services.applicant_service import ApplicantService
from app.schemas.ocr import CVUploadResponse, OCRResultResponse
from app.services.ocr_service import OCRService

router = APIRouter()


async def authorize_applicant(applicant_id: UUID, user: Dict[str, Any]) -> Dict[str, Any]:
    applicant = await ApplicantService.get_applicant_by_id(str(applicant_id))
    if user['role'] not in {'ADMIN', 'TEKNIK_SORUMLU'} and applicant['email'].casefold() != user['email'].casefold():
        raise HTTPException(status_code=403, detail='You can access only your own CV.')
    return applicant


@router.get('/download-cv/{applicant_id}', response_class=FileResponse)
async def download_cv(applicant_id: UUID, current_user: Dict[str, Any] = Depends(get_current_user)) -> FileResponse:
    applicant = await authorize_applicant(applicant_id, current_user)
    stored = applicant.get('cv_file_path')
    if not stored:
        raise HTTPException(status_code=404, detail='No CV uploaded.')
    path = Path(stored).resolve()
    root = Path(settings.UPLOAD_DIR).resolve()
    if not path.is_relative_to(root) or not path.is_file():
        raise HTTPException(status_code=404, detail='CV file not found.')
    return FileResponse(path, filename=path.name)


@router.post("/upload-cv/{applicant_id}", response_model=CVUploadResponse)
async def upload_and_process_cv(
    applicant_id: UUID,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    async_ocr: bool = False,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Any:
    """
    Upload a resume/CV document (PDF or image).
    When async_ocr=True, validates and stores the CV immediately and executes OCR in the background.
    """
    await authorize_applicant(applicant_id, current_user)
    if async_ocr:
        result = await OCRService.save_uploaded_cv_only(str(applicant_id), file)
        background_tasks.add_task(OCRService.run_background_ocr, str(applicant_id), result["file_path"])
        return result
    return await OCRService.process_applicant_cv(str(applicant_id), file)


@router.get("/results/{applicant_id}", response_model=OCRResultResponse)
async def get_applicant_ocr_results(
    applicant_id: UUID,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Any:
    """Retrieve the latest OCR text and structured parsed data for an applicant."""
    await authorize_applicant(applicant_id, current_user)
    return await OCRService.get_ocr_result_by_applicant(str(applicant_id))


@router.post("/reanalyze/{applicant_id}", response_model=OCRResultResponse)
async def reanalyze_applicant_cv(
    applicant_id: UUID,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Any:
    """Re-run the OCR & CVParser pipeline on an applicant's already uploaded CV."""
    applicant = await authorize_applicant(applicant_id, current_user)
    stored = applicant.get("cv_file_path")
    if not stored:
        raise HTTPException(status_code=404, detail="No CV uploaded.")
    return await OCRService.reanalyze_applicant_cv(str(applicant_id), stored)

