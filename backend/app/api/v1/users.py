from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends

from app.api.deps import get_current_admin
from app.schemas.auth import UserResponse
from app.services.auth_service import AuthService

router = APIRouter()


@router.get("/", response_model=List[UserResponse])
async def list_users(role: Optional[str] = None, _: Dict[str, Any] = Depends(get_current_admin)) -> Any:
    return await AuthService.list_users(role)
