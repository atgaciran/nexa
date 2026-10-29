from typing import Any, List, Dict
from fastapi import APIRouter, Depends

from app.api.deps import get_current_user
from app.schemas.test import TestCreate, TestResponse, TestUpdateScore
from app.services.test_service import TestService

router = APIRouter()


@router.post("/assign", response_model=TestResponse)
async def assign_test(
    test_in: TestCreate,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Any:
    """Assign a technical skill or test assessment to an applicant."""
    return await TestService.assign_test(test_in, assigned_by_id=current_user["id"])


@router.get("/applicant/{applicant_id}", response_model=List[TestResponse])
async def get_applicant_tests(
    applicant_id: int,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Any:
    """List all tests assigned to a specific applicant."""
    return await TestService.get_tests_by_applicant(applicant_id)


@router.get("/", response_model=List[TestResponse])
async def list_all_tests(
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Any:
    """List all assigned tests across the system."""
    return await TestService.list_all_tests()


@router.patch("/{test_id}/score")
async def update_test_score(
    test_id: int,
    score_in: TestUpdateScore,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Any:
    """Record test results, score, and assessment feedback."""
    return await TestService.update_test_score(test_id, score_in)

