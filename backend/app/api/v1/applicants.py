from typing import Any, Dict, List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response, status
from app.api.deps import get_current_admin, get_current_evaluator, get_current_user
from app.schemas.applicant import (
    ApplicantCommentCreate,
    ApplicantCommentResponse,
    ApplicantCreate,
    ApplicantResponse,
    ApplicantUpdate,
    ApplicantUpdateStatus,
    PreInterviewNotesUpdate,
)
from app.schemas.auth import CandidateInviteResponse
from app.services.applicant_service import ApplicantService
from app.services.auth_service import AuthService

router = APIRouter()

@router.get("/", response_model=List[ApplicantResponse])
async def list_applicants(
    search: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    position: Optional[str] = None,
    limit: int = Query(25, ge=1, le=100),
    offset: int = Query(0, ge=0),
    location: Optional[str] = Query(None, max_length=150),
    skills: Optional[str] = Query(None, max_length=300),
    min_experience: Optional[float] = Query(None, ge=0, le=80),
    education: Optional[str] = Query(None, max_length=150),
    cv_text: Optional[str] = Query(None, max_length=150),
    _: Dict[str, Any] = Depends(get_current_evaluator),
) -> Any:
    return await ApplicantService.list_applicants(
        search, status_filter, position, limit, offset, location=location, skills=skills,
        min_experience=min_experience, education=education, cv_text=cv_text,
    )

@router.post("/", response_model=ApplicantResponse, status_code=status.HTTP_201_CREATED)
async def create_applicant(applicant: ApplicantCreate, _: Dict[str, Any] = Depends(get_current_admin)) -> Any:
    return await ApplicantService.create_applicant(applicant)

@router.patch("/{applicant_id}", response_model=ApplicantResponse)
async def update_applicant(applicant_id: UUID, applicant: ApplicantUpdate, _: Dict[str, Any] = Depends(get_current_admin)) -> Any:
    return await ApplicantService.update_applicant(str(applicant_id), applicant)

@router.delete("/{applicant_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_applicant(applicant_id: UUID, _: Dict[str, Any] = Depends(get_current_admin)) -> Response:
    await ApplicantService.delete_applicant(str(applicant_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)

@router.get("/{applicant_id}", response_model=ApplicantResponse)
async def get_applicant(applicant_id: UUID, _: Dict[str, Any] = Depends(get_current_evaluator)) -> Any:
    return await ApplicantService.get_applicant_by_id(str(applicant_id))

@router.patch("/{applicant_id}/status", response_model=ApplicantResponse)
async def update_status(applicant_id: UUID, body: ApplicantUpdateStatus, _: Dict[str, Any] = Depends(get_current_admin)) -> Any:
    return await ApplicantService.update_status(str(applicant_id), body.status)

@router.patch("/{applicant_id}/notes", response_model=ApplicantResponse)
async def update_notes(applicant_id: UUID, body: PreInterviewNotesUpdate, _: Dict[str, Any] = Depends(get_current_admin)) -> Any:
    return await ApplicantService.update_notes(str(applicant_id), body.pre_interview_notes)

@router.post("/{applicant_id}/kvkk", response_model=ApplicantResponse)
async def approve_kvkk(applicant_id: UUID, current_user: Dict[str, Any] = Depends(get_current_user)) -> Any:
    applicant = await ApplicantService.get_applicant_for_user(current_user["email"])
    if str(applicant["id"]) != str(applicant_id):
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="You can approve only your own consent.")
    return await ApplicantService.approve_kvkk(str(applicant_id))


@router.post("/{applicant_id}/invite", response_model=CandidateInviteResponse)
async def create_applicant_invite(applicant_id: UUID, _: Dict[str, Any] = Depends(get_current_admin)) -> Any:
    return await AuthService.create_candidate_invite(str(applicant_id))


@router.get("/{applicant_id}/comments", response_model=List[ApplicantCommentResponse])
async def list_applicant_comments(applicant_id: UUID, _: Dict[str, Any] = Depends(get_current_evaluator)) -> Any:
    return await ApplicantService.list_comments(str(applicant_id))


@router.post("/{applicant_id}/comments", response_model=ApplicantCommentResponse, status_code=status.HTTP_201_CREATED)
async def create_applicant_comment(
    applicant_id: UUID,
    body: ApplicantCommentCreate,
    current_user: Dict[str, Any] = Depends(get_current_evaluator),
) -> Any:
    return await ApplicantService.add_comment(str(applicant_id), body.comment, current_user)
