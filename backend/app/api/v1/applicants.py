from typing import Any, List, Dict
from fastapi import APIRouter, Depends

from app.api.deps import get_current_user
from app.schemas.applicant import ApplicantCreate, ApplicantResponse, ApplicantUpdateStatus
from app.services.applicant_service import ApplicantService

router = APIRouter()


@router.get("/", response_model=List[ApplicantResponse])
async def list_applicants(
    current_user: Dict[str, Any] = Depends(get_current_user)
) -> Any:
    """Retrieve all applicants with test and interview aggregate counts."""
    return await ApplicantService.get_all_applicants()


@router.post("/", response_model=ApplicantResponse)
async def create_applicant(
    applicant_in: ApplicantCreate,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Any:
    """Create a new job applicant profile."""
    return await ApplicantService.create_applicant(applicant_in)


@router.get("/{applicant_id}", response_model=ApplicantResponse)
async def get_applicant(
    applicant_id: int,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Any:
    """Get single applicant details by ID."""
    return await ApplicantService.get_applicant_by_id(applicant_id)


@router.patch("/{applicant_id}/status")
async def update_applicant_status(
    applicant_id: int,
    status_in: ApplicantUpdateStatus,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Any:
    """Update an applicant's hiring pipeline status."""
    return await ApplicantService.update_applicant_status(applicant_id, status_in.status)


@router.delete("/{applicant_id}")
async def delete_applicant(
    applicant_id: int,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Any:
    """Delete an applicant profile and related records."""
    return await ApplicantService.delete_applicant(applicant_id)

