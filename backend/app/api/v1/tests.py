from typing import Any, Dict, List

from uuid import UUID

from fastapi import APIRouter, Depends, Response, status
from app.api.deps import get_current_admin, get_current_evaluator
from app.schemas.test import ExamAssignmentCreate, ExamAssignmentResponse, ExamCreate, ExamDetailResponse, ExamResponse, ExamReviewResponse, ExamUpdate
from app.services.test_service import TestService

router = APIRouter()

@router.get("/", response_model=List[ExamResponse])
async def list_exams(_: Dict[str, Any] = Depends(get_current_evaluator)) -> Any:
    return await TestService.list_exams()

@router.post("/", response_model=ExamResponse, status_code=status.HTTP_201_CREATED)
async def create_exam(exam: ExamCreate, user: Dict[str, Any] = Depends(get_current_admin)) -> Any:
    return await TestService.create_exam(exam, str(user["id"]))

@router.get("/assignments", response_model=List[ExamAssignmentResponse])
async def list_assignments(_: Dict[str, Any] = Depends(get_current_evaluator)) -> Any:
    return await TestService.list_assignments()

@router.get("/assignments/{assignment_id}/review", response_model=ExamReviewResponse)
async def get_assignment_review(assignment_id: UUID, _: Dict[str, Any] = Depends(get_current_evaluator)) -> Any:
    return await TestService.get_assignment_review(str(assignment_id))

@router.get("/{exam_id}", response_model=ExamDetailResponse)
async def get_exam(exam_id: UUID, _: Dict[str, Any] = Depends(get_current_evaluator)) -> Any:
    return await TestService.get_exam(str(exam_id))

@router.patch("/{exam_id}", response_model=ExamDetailResponse)
async def update_exam(exam_id: UUID, exam: ExamUpdate, _: Dict[str, Any] = Depends(get_current_admin)) -> Any:
    return await TestService.update_exam(str(exam_id), exam)

@router.delete("/{exam_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_exam(exam_id: UUID, _: Dict[str, Any] = Depends(get_current_admin)) -> Response:
    await TestService.delete_exam(str(exam_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)

@router.post("/assign", response_model=ExamAssignmentResponse, status_code=status.HTTP_201_CREATED)
async def assign_exam(assignment: ExamAssignmentCreate, _: Dict[str, Any] = Depends(get_current_admin)) -> Any:
    return await TestService.assign_exam(assignment)

@router.post("/reassign", response_model=ExamAssignmentResponse, status_code=status.HTTP_201_CREATED)
async def reassign_exam(assignment: ExamAssignmentCreate, _: Dict[str, Any] = Depends(get_current_admin)) -> Any:
    return await TestService.assign_exam(assignment, retry=True)

@router.delete("/{exam_id}/assignments/{applicant_id}", status_code=status.HTTP_204_NO_CONTENT)
async def unassign_exam(exam_id: UUID, applicant_id: UUID, _: Dict[str, Any] = Depends(get_current_admin)) -> Response:
    await TestService.unassign_exam(str(exam_id), str(applicant_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)

