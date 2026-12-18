from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field


class HealthResponse(BaseModel):
    status: str = Field(..., description="API health status")
    service: str = Field(..., description="Service name")
    version: str = Field(..., description="Service version")
