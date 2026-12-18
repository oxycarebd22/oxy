from typing import List

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )

    # App
    APP_ENV: str = "development"
    APP_SECRET_KEY: str = Field(..., min_length=32)
    APP_NAME: str = "AdSense Publishing Network API"
    APP_VERSION: str = "0.1.0"

    # Database
    DATABASE_URL: str = Field(..., description="PostgreSQL connection URL")

    # CORS
    CORS_ORIGINS: List[str] = Field(default_factory=lambda: ["http://localhost:3000"])

    # Security
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    ALGORITHM: str = "HS256"

    # Pagination
    DEFAULT_PAGE_SIZE: int = 20
    MAX_PAGE_SIZE: int = 100

    # Media
    MEDIA_ROOT: str = Field(default="/tmp/media", description="Root directory for media uploads")

    # Redis (for rate limiting)
    REDIS_URL: str = Field(default="memory://", description="Redis URL for rate limiting")


settings = Settings()
