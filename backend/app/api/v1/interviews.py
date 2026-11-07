from typing import Any, Dict, List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from app.api.deps import get_current_evaluator, get_current_user
from app.schemas.interview import InterviewCreate, InterviewResponse, InterviewUpdateStatus
from app.services.applicant_service import ApplicantService
from app.services.interview_service import InterviewService

router = APIRouter()

@router.get("/", response_model=List[InterviewResponse])
async def list_interviews(user: Dict[str, Any] = Depends(get_current_user)) -> Any:
    applicant_id = None
    if user["role"] == "ADAY":
        applicant_id = str((await ApplicantService.get_applicant_for_user(user["email"]))["id"])
    return await InterviewService.list_interviews(applicant_id)

@router.post("/", response_model=InterviewResponse, status_code=status.HTTP_201_CREATED)
async def schedule_interview(interview: InterviewCreate, user: Dict[str, Any] = Depends(get_current_evaluator)) -> Any:
    return await InterviewService.schedule_interview(interview, user)

@router.patch("/{interview_id}/status", response_model=InterviewResponse)
async def update_interview(interview_id: UUID, update: InterviewUpdateStatus, _: Dict[str, Any] = Depends(get_current_evaluator)) -> Any:
    return await InterviewService.update_status(str(interview_id), update)
