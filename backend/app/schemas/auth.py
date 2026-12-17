from datetime import datetime
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field

Role = Literal["ADMIN", "TEKNIK_SORUMLU", "ADAY"]


class ApiModel(BaseModel):
    """Accept snake_case/camelCase input and serialize API responses as camelCase."""

    model_config = ConfigDict(populate_by_name=True, alias_generator=lambda value: "".join(
        [value.split("_")[0], *[part.title() for part in value.split("_")[1:]]]
    ))


class UserBase(ApiModel):
    name: str = Field(min_length=1, max_length=150)
    email: EmailStr
    role: Role = "ADAY"
    title: Optional[str] = None
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    address: Optional[str] = None
    department: Optional[str] = None
    bio: Optional[str] = None


class UserCreate(UserBase):
    password: str = Field(min_length=8, max_length=128)


class UserLogin(ApiModel):
    email: EmailStr
    password: str


class UserProfileUpdate(ApiModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=150)
    email: Optional[EmailStr] = None
    title: Optional[str] = None
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    address: Optional[str] = None
    department: Optional[str] = None
    bio: Optional[str] = None


class UserAdminUpdate(UserProfileUpdate):
    role: Optional[Role] = None
    is_active: Optional[bool] = None


class PasswordUpdate(ApiModel):
    current_password: str
    new_password: str = Field(min_length=8, max_length=128)


class UserResponse(UserBase):
    id: UUID
    is_active: bool = True
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class Token(ApiModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class CandidateInviteResponse(ApiModel):
    invite_token: str
    invite_path: str
    email: EmailStr
    applicant_name: str
    expires_in_days: int = 7
    already_registered: bool = False


class CandidateInvitePreview(ApiModel):
    applicant_id: UUID
    applicant_name: str
    email: EmailStr
    applied_position: str
    kvkk_approved: bool = False


class CandidateInviteAccept(ApiModel):
    token: str = Field(min_length=10)
    password: str = Field(min_length=8, max_length=128)
