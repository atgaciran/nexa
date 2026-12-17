from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List
from uuid import UUID

import jwt
from fastapi import APIRouter, Depends, HTTPException, status
from app.api.deps import get_current_evaluator, get_current_user
from app.core.config import settings
from app.schemas.interview import (
    InterviewCreate,
    InterviewResponse,
    InterviewTokenResponse,
    InterviewUpdateStatus,
)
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


@router.post("/{interview_id}/token", response_model=InterviewTokenResponse)
async def create_interview_token(
    interview_id: UUID,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Any:
    """
    Generate a room-scoped LiveKit JWT access token for an authorized participant.
    - ADMIN / TEKNIK_SORUMLU: joins as room moderator (roomAdmin=True)
    - ADAY: allowed only for their own scheduled interview
    """
    if not (settings.LIVEKIT_URL and settings.LIVEKIT_API_KEY and settings.LIVEKIT_API_SECRET):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="LiveKit yapılandırması eksik. Lütfen backend/.env dosyasına LIVEKIT_URL, LIVEKIT_API_KEY ve LIVEKIT_API_SECRET değerlerini ekleyin.",
        )

    applicant_id = None
    if user["role"] == "ADAY":
        applicant_id = str((await ApplicantService.get_applicant_for_user(user["email"]))["id"])

    interviews = await InterviewService.list_interviews(applicant_id)
    target = next((item for item in interviews if str(item["id"]) == str(interview_id)), None)
    if not target:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Görüşme bulunamadı veya bu odaya erişim yetkiniz yok.",
        )
    if target.get("status") != "PLANLANDI":
        reason = "tamamlanmış" if target.get("status") == "TAMAMLANDI" else "iptal edilmiş"
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Bu görüşme {reason} olduğu için odaya katılım kapalıdır.",
        )

    is_moderator = user["role"] in ("ADMIN", "TEKNIK_SORUMLU")
    room_name = f"nexa-interview-{interview_id}"
    now = datetime.now(timezone.utc)
    payload = {
        "iss": settings.LIVEKIT_API_KEY,
        "sub": str(user["id"]),
        "name": user.get("name") or user["email"],
        "nbf": int(now.timestamp()),
        "exp": int((now + timedelta(hours=4)).timestamp()),
        "video": {
            "roomJoin": True,
            "room": room_name,
            "roomAdmin": is_moderator,
            "canPublish": True,
            "canSubscribe": True,
            "canPublishData": True,
        },
    }
    token = jwt.encode(payload, settings.LIVEKIT_API_SECRET, algorithm="HS256")
    return {
        "token": token,
        "server_url": settings.LIVEKIT_URL,
        "room_name": room_name,
        "participant_name": user.get("name") or user["email"],
        "is_moderator": is_moderator,
    }
