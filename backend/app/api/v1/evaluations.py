from typing import Any, Dict, List

from fastapi import APIRouter, Depends, status
from app.api.deps import get_current_evaluator
from app.schemas.evaluation import CriteriaCreate, CriteriaResponse, EvaluationCreate, EvaluationResponse
from app.services.evaluation_service import EvaluationService

router = APIRouter()

@router.get("/criteria", response_model=List[CriteriaResponse])
async def list_criteria(_: Dict[str, Any] = Depends(get_current_evaluator)) -> Any:
    return await EvaluationService.list_criteria()

@router.post("/criteria", response_model=CriteriaResponse, status_code=status.HTTP_201_CREATED)
async def create_criteria(criteria: CriteriaCreate, user: Dict[str, Any] = Depends(get_current_evaluator)) -> Any:
    return await EvaluationService.create_criteria(criteria, str(user["id"]))

@router.post("/", response_model=EvaluationResponse, status_code=status.HTTP_201_CREATED)
async def create_evaluation(evaluation: EvaluationCreate, user: Dict[str, Any] = Depends(get_current_evaluator)) -> Any:
    return await EvaluationService.create_evaluation(evaluation, user)
