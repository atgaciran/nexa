from typing import Any, List, Dict
from fastapi import APIRouter, Depends

from app.api.deps import get_current_user
from app.schemas.interview import InterviewCreate, InterviewResponse, InterviewUpdate
from app.services.interview_service import InterviewService

router = APIRouter()


@router.post("/schedule", response_model=InterviewResponse)
async def schedule_interview(
    interview_in: InterviewCreate,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Any:
    """Schedule a video conference or in-person interview for an applicant."""
    return await InterviewService.schedule_interview(interview_in, current_user_id=current_user["id"])


@router.get("/applicant/{applicant_id}", response_model=List[InterviewResponse])
async def get_applicant_interviews(
    applicant_id: int,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Any:
    """Retrieve all interviews scheduled for a specific applicant."""
    return await InterviewService.get_interviews_by_applicant(applicant_id)


@router.get("/upcoming", response_model=List[InterviewResponse])
async def get_upcoming_interviews(
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Any:
    """Retrieve all upcoming interviews for the HR dashboard."""
    return await InterviewService.get_upcoming_interviews()


@router.patch("/{interview_id}")
async def update_interview(
    interview_id: int,
    update_in: InterviewUpdate,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Any:
    """Update interview status, notes, or candidate evaluation rating."""
    return await InterviewService.update_interview(interview_id, update_in)

