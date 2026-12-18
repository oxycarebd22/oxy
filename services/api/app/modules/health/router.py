from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db

router = APIRouter(tags=["Health"])


class HealthStatusResponse(BaseModel):
    """API and database readiness payload."""

    status: str
    service: str
    version: str
    database: str


@router.get("/health", response_model=HealthStatusResponse)
def get_health(db: Session = Depends(get_db)) -> HealthStatusResponse:
    """Check API process and PostgreSQL database connectivity."""
    try:
        db.execute(text("SELECT 1"))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database unavailable",
        ) from exc

    return HealthStatusResponse(
        status="ok",
        service=settings.APP_NAME,
        version=settings.APP_VERSION,
        database="ok",
    )
