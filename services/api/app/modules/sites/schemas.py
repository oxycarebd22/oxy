from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.modules.sites.models import SiteStatus


class SiteResponse(BaseModel):
    """Public site configuration returned for the resolved domain/key."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    site_id: str
    name: str
    domain: str
    description: str | None = None
    logo_url: str | None = None
    favicon_url: str | None = None
    og_image_url: str | None = None
    status: SiteStatus
    is_default: bool
    created_at: datetime
    updated_at: datetime
