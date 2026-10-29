from typing import Any, Dict
from fastapi import APIRouter, Depends
from fastapi.security import OAuth2PasswordRequestForm

from app.api.deps import get_current_user
from app.schemas.auth import UserCreate, UserLogin, UserResponse, Token
from app.services.auth_service import AuthService

router = APIRouter()


@router.post("/register", response_model=UserResponse)
async def register(user_in: UserCreate) -> Any:
    """Register a new HR or Administrator account."""
    return await AuthService.register_user(user_in)


@router.post("/login", response_model=Token)
async def login(login_in: UserLogin) -> Any:
    """Log in with email and password to receive a JWT access token."""
    return await AuthService.authenticate_user(login_in)


@router.post("/login/access-token", response_model=Token)
async def login_access_token(form_data: OAuth2PasswordRequestForm = Depends()) -> Any:
    """OAuth2 compatible token login, getting an access token for future requests."""
    login_in = UserLogin(email=form_data.username, password=form_data.password)
    return await AuthService.authenticate_user(login_in)


@router.get("/me", response_model=UserResponse)
async def read_current_user(current_user: Dict[str, Any] = Depends(get_current_user)) -> Any:
    """Get profile information for the currently authenticated HR user."""
    return current_user

