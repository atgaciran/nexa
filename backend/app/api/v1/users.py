from typing import Any, Dict, List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Response, status

from app.api.deps import get_current_admin
from app.schemas.auth import UserAdminUpdate, UserResponse
from app.services.auth_service import AuthService

router = APIRouter()


@router.get("/", response_model=List[UserResponse])
async def list_users(role: Optional[str] = None, _: Dict[str, Any] = Depends(get_current_admin)) -> Any:
    return await AuthService.list_users(role)


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(user_id: UUID, _: Dict[str, Any] = Depends(get_current_admin)) -> Any:
    return await AuthService.get_user(str(user_id))


@router.patch("/{user_id}", response_model=UserResponse)
async def update_user(user_id: UUID, user: UserAdminUpdate, _: Dict[str, Any] = Depends(get_current_admin)) -> Any:
    return await AuthService.update_user(str(user_id), user)


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(user_id: UUID, current_user: Dict[str, Any] = Depends(get_current_admin)) -> Response:
    if str(user_id) == str(current_user["id"]):
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="You cannot delete your own account.")
    await AuthService.delete_user(str(user_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)
