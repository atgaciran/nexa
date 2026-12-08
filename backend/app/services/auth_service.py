from typing import Any, Dict, List, Optional

from fastapi import HTTPException, status

from app.core.security import create_access_token, get_password_hash, verify_password
from app.db.session import db
from app.db.sql_loader import sql_registry
from app.schemas.auth import PasswordUpdate, UserAdminUpdate, UserCreate, UserLogin, UserProfileUpdate


class AuthService:
    @staticmethod
    async def register_user(user_in: UserCreate) -> Dict[str, Any]:
        if await db.fetch_one(sql_registry.get("get_user_by_email"), user_in.email):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered.")
        return await db.fetch_one(sql_registry.get("create_user"), user_in.name, user_in.email, get_password_hash(user_in.password), user_in.role, user_in.title, user_in.phone, user_in.avatar_url, user_in.address, user_in.department, user_in.bio)

    @staticmethod
    async def authenticate_user(login_in: UserLogin) -> Dict[str, Any]:
        user = await db.fetch_one(sql_registry.get("get_user_by_email"), login_in.email)
        if not user or not verify_password(login_in.password, user["password_hash"]):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect email or password.")
        if not user.get("is_active", True):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Inactive user account.")
        return {"access_token": create_access_token(user["id"]), "token_type": "bearer", "user": user}

    @staticmethod
    async def get_current_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
        return await db.fetch_one(sql_registry.get("get_user_by_id"), user_id)

    @staticmethod
    async def update_profile(user_id: str, profile: UserProfileUpdate) -> Dict[str, Any]:
        updated = await db.fetch_one(sql_registry.get("update_user_profile"), user_id, profile.name, profile.email, profile.phone, profile.title, profile.avatar_url, profile.address, profile.department, profile.bio)
        if not updated:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
        return updated

    @staticmethod
    async def update_password(user: Dict[str, Any], password: PasswordUpdate) -> None:
        stored = await db.fetch_one(sql_registry.get("get_user_by_email"), user["email"])
        if not stored or not verify_password(password.current_password, stored["password_hash"]):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect.")
        await db.execute(sql_registry.get("update_user_password"), user["id"], get_password_hash(password.new_password))

    @staticmethod
    async def list_users(role: Optional[str] = None) -> List[Dict[str, Any]]:
        return await db.fetch_all(sql_registry.get("list_users"), role)

    @staticmethod
    async def get_user(user_id: str) -> Dict[str, Any]:
        user = await db.fetch_one(sql_registry.get("get_user_by_id"), user_id)
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
        return user

    @staticmethod
    async def update_user(user_id: str, user: UserAdminUpdate) -> Dict[str, Any]:
        updated = await db.fetch_one(
            sql_registry.get("update_user"), user_id, user.name, user.email, user.phone,
            user.title, user.avatar_url, user.address, user.department, user.bio,
            user.role, user.is_active,
        )
        if not updated:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
        return updated

    @staticmethod
    async def delete_user(user_id: str) -> None:
        deleted = await db.fetch_one(sql_registry.get("delete_user"), user_id)
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
