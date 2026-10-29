from typing import Optional, Dict, Any
from fastapi import HTTPException, status
from app.core.security import get_password_hash, verify_password, create_access_token
from app.db.session import db
from app.db.sql_loader import sql_registry
from app.schemas.auth import UserCreate, UserLogin


# Default Raw SQL Fallbacks in case query files are being edited by Yakup
DEFAULT_CREATE_USER = """
INSERT INTO users (email, password_hash, full_name, role)
VALUES ($1, $2, $3, $4::user_role)
RETURNING id, email, full_name, role, is_active, created_at;
"""

DEFAULT_GET_USER_BY_EMAIL = """
SELECT id, email, password_hash, full_name, role, is_active, last_login, created_at
FROM users
WHERE email = $1;
"""

DEFAULT_GET_USER_BY_ID = """
SELECT id, email, full_name, role, is_active, last_login, created_at
FROM users
WHERE id = $1;
"""

DEFAULT_UPDATE_LAST_LOGIN = """
UPDATE users
SET last_login = CURRENT_TIMESTAMP
WHERE id = $1;
"""


class AuthService:
    @staticmethod
    async def register_user(user_in: UserCreate) -> Dict[str, Any]:
        """Registers a new user (HR personnel or Admin) with Passlib bcrypt password hashing."""
        get_user_sql = sql_registry.get("get_user_by_email", DEFAULT_GET_USER_BY_EMAIL)
        existing_user = await db.fetch_one(get_user_sql, user_in.email)
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A user with this email address already exists.",
            )

        hashed_password = get_password_hash(user_in.password)
        create_user_sql = sql_registry.get("create_user", DEFAULT_CREATE_USER)
        
        new_user = await db.fetch_one(
            create_user_sql,
            user_in.email,
            hashed_password,
            user_in.full_name,
            user_in.role,
        )
        return new_user

    @staticmethod
    async def authenticate_user(login_in: UserLogin) -> Dict[str, Any]:
        """Validates user credentials and issues a JWT access token."""
        get_user_sql = sql_registry.get("get_user_by_email", DEFAULT_GET_USER_BY_EMAIL)
        user = await db.fetch_one(get_user_sql, login_in.email)
        
        if not user or not verify_password(login_in.password, user["password_hash"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password.",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        if not user.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Inactive user account.",
            )

        # Update last login timestamp
        update_login_sql = sql_registry.get("update_last_login", DEFAULT_UPDATE_LAST_LOGIN)
        await db.execute(update_login_sql, user["id"])

        token = create_access_token(subject=user["id"])
        return {
            "access_token": token,
            "token_type": "bearer",
            "user": user,
        }

    @staticmethod
    async def get_current_user_by_id(user_id: int) -> Optional[Dict[str, Any]]:
        """Retrieves user profile by ID."""
        get_user_sql = sql_registry.get("get_user_by_id", DEFAULT_GET_USER_BY_ID)
        return await db.fetch_one(get_user_sql, user_id)

