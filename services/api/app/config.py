"""Application configuration."""

import os


class Settings:
    """Application settings loaded from environment variables."""
    
    # Application
    APP_NAME = os.getenv("APP_NAME", "AdSense Publishing Network")
    APP_VERSION = os.getenv("APP_VERSION", "0.1.0")
    DEBUG = os.getenv("DEBUG", "False").lower() == "true"
    
    # API
    API_HOST = os.getenv("API_HOST", "0.0.0.0")
    API_PORT = int(os.getenv("API_PORT", 8000))
    API_TITLE = os.getenv("API_TITLE", "AdSense Publishing Network API")
    
    # Database
    DATABASE_URL = os.getenv(
        "DATABASE_URL",
        "postgresql://postgres:postgres@localhost:5432/adsense_publishing"
    )
    
    # Security
    SECRET_KEY = os.getenv("SECRET_KEY", "change-me-to-a-secure-secret-key-in-production")
    ALGORITHM = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 30))
    
    # CORS
    CORS_ORIGINS = os.getenv("CORS_ORIGINS", "*").split(",")
    
    # Admin
    ADMIN_ENABLED = os.getenv("ADMIN_ENABLED", "False").lower() == "true"


settings = Settings()
