from typing import Any, Dict, List

from fastapi import APIRouter, Depends, status
from app.api.deps import get_current_admin, get_current_evaluator
from app.schemas.test import ExamAssignmentCreate, ExamAssignmentResponse, ExamCreate, ExamResponse
from app.services.test_service import TestService

router = APIRouter()

@router.get("/", response_model=List[ExamResponse])
async def list_exams(_: Dict[str, Any] = Depends(get_current_evaluator)) -> Any:
    return await TestService.list_exams()

@router.post("/", response_model=ExamResponse, status_code=status.HTTP_201_CREATED)
async def create_exam(exam: ExamCreate, user: Dict[str, Any] = Depends(get_current_admin)) -> Any:
    return await TestService.create_exam(exam, str(user["id"]))

@router.post("/assign", response_model=ExamAssignmentResponse, status_code=status.HTTP_201_CREATED)
async def assign_exam(assignment: ExamAssignmentCreate, _: Dict[str, Any] = Depends(get_current_admin)) -> Any:
    return await TestService.assign_exam(assignment)

