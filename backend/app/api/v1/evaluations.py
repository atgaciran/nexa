from typing import Any, Dict, List
from uuid import UUID

from fastapi import APIRouter, Depends, Response, status
from app.api.deps import get_current_evaluator
from app.schemas.evaluation import CriteriaCreate, CriteriaResponse, CriteriaUpdate, EvaluationCreate, EvaluationResponse
from app.services.evaluation_service import EvaluationService

router = APIRouter()

@router.get("/criteria", response_model=List[CriteriaResponse])
async def list_criteria(_: Dict[str, Any] = Depends(get_current_evaluator)) -> Any:
    return await EvaluationService.list_criteria()

@router.post("/criteria", response_model=CriteriaResponse, status_code=status.HTTP_201_CREATED)
async def create_criteria(criteria: CriteriaCreate, user: Dict[str, Any] = Depends(get_current_evaluator)) -> Any:
    return await EvaluationService.create_criteria(criteria, str(user["id"]))

@router.get("/criteria/{criteria_id}", response_model=CriteriaResponse)
async def get_criteria(criteria_id: UUID, _: Dict[str, Any] = Depends(get_current_evaluator)) -> Any:
    return await EvaluationService.get_criteria(str(criteria_id))

@router.patch("/criteria/{criteria_id}", response_model=CriteriaResponse)
async def update_criteria(criteria_id: UUID, criteria: CriteriaUpdate, _: Dict[str, Any] = Depends(get_current_evaluator)) -> Any:
    return await EvaluationService.update_criteria(str(criteria_id), criteria)

@router.delete("/criteria/{criteria_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_criteria(criteria_id: UUID, _: Dict[str, Any] = Depends(get_current_evaluator)) -> Response:
    await EvaluationService.delete_criteria(str(criteria_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)

@router.post("/", response_model=EvaluationResponse, status_code=status.HTTP_201_CREATED)
async def create_evaluation(evaluation: EvaluationCreate, user: Dict[str, Any] = Depends(get_current_evaluator)) -> Any:
    return await EvaluationService.create_evaluation(evaluation, user)
