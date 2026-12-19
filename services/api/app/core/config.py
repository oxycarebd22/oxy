import secrets
import warnings
from typing import List

from pydantic import Field, field_validator, model_validator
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
    APP_SECRET_KEY: str = Field(..., min_length=32, description="JWT signing key - must be >= 32 chars")
    APP_NAME: str = "AdSense Publishing Network API"
    APP_VERSION: str = "0.1.0"

    # Database
    DATABASE_URL: str = Field(..., description="PostgreSQL connection URL")

    # CORS
    CORS_ORIGINS: List[str] = Field(default_factory=lambda: ["http://localhost:3000"])

    # Security
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=30, ge=5, le=1440)
    REFRESH_TOKEN_EXPIRE_DAYS: int = Field(default=7, ge=1, le=30)
    ALGORITHM: str = "HS256"

    # Password Policy
    PASSWORD_MIN_LENGTH: int = Field(default=12, ge=8, le=128)
    PASSWORD_REQUIRE_UPPER: bool = True
    PASSWORD_REQUIRE_LOWER: bool = True
    PASSWORD_REQUIRE_DIGIT: bool = True
    PASSWORD_REQUIRE_SPECIAL: bool = True

    # Account Lockout
    LOGIN_MAX_ATTEMPTS: int = Field(default=5, ge=3, le=20)
    LOGIN_LOCKOUT_MINUTES: int = Field(default=15, ge=5, le=60)

    # Token Revocation
    TOKEN_BLACKLIST_ENABLED: bool = True
    TOKEN_BLACKLIST_TTL_DAYS: int = Field(default=30, ge=1, le=90)

    # Pagination
    DEFAULT_PAGE_SIZE: int = 20
    MAX_PAGE_SIZE: int = 100

    # Media
    MEDIA_ROOT: str = Field(default="./media", description="Root directory for media uploads")

    # Redis (for rate limiting)
    REDIS_URL: str = Field(default="memory://", description="Redis URL for rate limiting")

    # Rate Limiting
    RATE_LIMIT_DEFAULT: str = "100/minute"
    RATE_LIMIT_LOGIN: str = "5/minute"
    RATE_LIMIT_REGISTER: str = "3/minute"
    RATE_LIMIT_ADMIN: str = "200/minute"

    # Security Headers
    SECURE_HEADERS_ENABLED: bool = True
    HSTS_MAX_AGE: int = 31536000

    @field_validator("APP_SECRET_KEY")
    @classmethod
    def validate_secret_key(cls, v: str) -> str:
        """Validate secret key is not a default/placeholder value."""
        placeholders = [
            "change-me",
            "CHANGE_ME",
            "local-dev-secret",
            "test-secret",
            "dev-secret",
            "insecure",
        ]
        v_lower = v.lower()
        for placeholder in placeholders:
            if placeholder in v_lower:
                message = (
                    f"APP_SECRET_KEY appears to be a placeholder value: '{v}'. "
                    "Generate a secure key with: python -c \"import secrets; print(secrets.token_urlsafe(32))\""
                )
                warnings.warn(message, UserWarning, stacklevel=2)
        return v

    @field_validator("DATABASE_URL")
    @classmethod
    def validate_database_url(cls, v: str) -> str:
        """Warn if using default postgres credentials."""
        if "postgres:postgres@" in v and "test" not in v.lower():
            warnings.warn(
                "DATABASE_URL uses default 'postgres:postgres' credentials. "
                "Change to a strong password for production.",
                UserWarning,
                stacklevel=2
            )
        return v

    @model_validator(mode="after")
    def validate_production_configuration(self) -> "Settings":
        """Fail closed in production if configuration is not production-ready."""
        if self.is_production:
            issues = self.validate_production_ready()
            if issues:
                raise ValueError(
                    "Production configuration is not ready: " + "; ".join(issues)
                )
        return self

    @property
    def is_production(self) -> bool:
        return self.APP_ENV.lower() == "production"

    @property
    def is_development(self) -> bool:
        return self.APP_ENV.lower() == "development"

    def validate_production_ready(self) -> list[str]:
        """Return list of issues preventing production deployment."""
        issues = []
        if self.is_production:
            if self.APP_SECRET_KEY.lower() in ["change-me", "local-dev-secret"]:
                issues.append("APP_SECRET_KEY must be a secure random value in production")
            if "postgres:postgres@" in self.DATABASE_URL:
                issues.append("DATABASE_URL must not use default credentials in production")
            if self.REDIS_URL == "memory://":
                issues.append("REDIS_URL must be configured for production rate limiting")
            if not self.SECURE_HEADERS_ENABLED:
                issues.append("SECURE_HEADERS_ENABLED should be true in production")
            if self.CORS_ORIGINS == ["http://localhost:3000"]:
                issues.append("CORS_ORIGINS must be configured for production domains")
        return issues


settings = Settings()

# Generate a secure secret key if not in production and using placeholder
if settings.is_development and settings.APP_SECRET_KEY.lower() in ["change-me", "local-dev-secret"]:
    # Generate ephemeral key for development only
    settings.APP_SECRET_KEY = f"dev-{secrets.token_urlsafe(32)}"
