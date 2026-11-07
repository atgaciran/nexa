from typing import Any, Dict

from fastapi import APIRouter, Depends, Response, status
from app.api.deps import get_current_user
from app.schemas.auth import PasswordUpdate, Token, UserCreate, UserLogin, UserProfileUpdate, UserResponse
from app.services.auth_service import AuthService

router = APIRouter()

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(user_in: UserCreate) -> Any:
    return await AuthService.register_user(user_in)

@router.post("/login", response_model=Token)
async def login(login_in: UserLogin) -> Any:
    return await AuthService.authenticate_user(login_in)

@router.get("/me", response_model=UserResponse)
async def me(current_user: Dict[str, Any] = Depends(get_current_user)) -> Any:
    return current_user

@router.put("/profile", response_model=UserResponse)
async def update_profile(profile: UserProfileUpdate, current_user: Dict[str, Any] = Depends(get_current_user)) -> Any:
    return await AuthService.update_profile(str(current_user["id"]), profile)

@router.put("/password", status_code=status.HTTP_204_NO_CONTENT)
async def update_password(password: PasswordUpdate, current_user: Dict[str, Any] = Depends(get_current_user)) -> Response:
    await AuthService.update_password(current_user, password)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

