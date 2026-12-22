import os
from typing import List, Union
from pydantic import AnyHttpUrl, Field, SecretStr, validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    PROJECT_NAME: str = "Nexa HR Management System"
    API_V1_STR: str = "/api/v1"
    
    # Security & JWT
    SECRET_KEY: str = "nexa_super_secret_jwt_key_change_in_production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # CORS
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
    ]

    # Database Configuration (PostgreSQL)
    POSTGRES_SERVER: str = "localhost"
    POSTGRES_PORT: int = 5432
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = "postgres"
    POSTGRES_DB: str = "nexa_db"
    
    # AI / Unlimited-OCR Engine Configuration
    OCR_ENGINE: str = "auto"  # "sglang", "transformers", "deepseek", or "auto"
    DEEPSEEK_API_KEY: SecretStr = SecretStr("")
    SGLANG_OCR_URL: str = "http://127.0.0.1:10000"
    OCR_CONNECT_TIMEOUT_SEC: float = Field(default=3, gt=0)
    OCR_READ_TIMEOUT_SEC: float = Field(default=45, gt=0)
    OCR_MODEL_NAME: str = "baidu/Unlimited-OCR-2"
    UPLOAD_DIR: str = os.path.join("uploads", "cvs")
    RECORDINGS_DIR: str = os.path.join("uploads", "recordings")

    # LiveKit Online Video Interviews Configuration
    LIVEKIT_URL: str = ""
    LIVEKIT_API_KEY: str = ""
    LIVEKIT_API_SECRET: str = ""
    
    @property
    def DATABASE_URL(self) -> str:
        return (
            f"postgresql://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}"
            f"@{self.POSTGRES_SERVER}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        )

    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "allow"


settings = Settings()

