from typing import Any, Dict, List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from app.api.deps import get_current_user
from app.schemas.test import ExamAssignmentResponse, ExamSolveResponse, ExamSubmission
from app.schemas.applicant import ApplicantResponse
from app.schemas.interview import InterviewResponse
from app.services.applicant_service import ApplicantService
from app.services.interview_service import InterviewService
from app.services.test_service import TestService

router = APIRouter()


async def candidate_profile(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    if user["role"] != "ADAY":
        raise HTTPException(status_code=403, detail="Candidate role required.")
    return await ApplicantService.get_applicant_for_user(user["email"])


@router.get("/my-status", response_model=ApplicantResponse)
async def my_status(applicant: Dict[str, Any] = Depends(candidate_profile)) -> Any:
    return applicant


@router.get("/my-meetings", response_model=List[InterviewResponse])
async def my_meetings(applicant: Dict[str, Any] = Depends(candidate_profile)) -> Any:
    return await InterviewService.list_interviews(str(applicant["id"]))


@router.get("/my-exams", response_model=List[ExamAssignmentResponse])
async def my_exams(applicant: Dict[str, Any] = Depends(candidate_profile)) -> Any:
    return await TestService.list_applicant_assignments(str(applicant["id"]))


@router.get("/my-exams/{assignment_id}/solve", response_model=ExamSolveResponse)
async def solve_exam(assignment_id: UUID, applicant: Dict[str, Any] = Depends(candidate_profile)) -> Any:
    return await TestService.get_exam_for_solving(str(assignment_id), str(applicant["id"]))


@router.post("/my-exams/{assignment_id}/submit", response_model=ExamAssignmentResponse)
async def submit_exam(assignment_id: UUID, submission: ExamSubmission, applicant: Dict[str, Any] = Depends(candidate_profile)) -> Any:
    return await TestService.submit_exam(str(assignment_id), str(applicant["id"]), submission)
