from fastapi import APIRouter, Depends

from app.dependencies.site import get_current_site
from app.modules.sites.models import Site
from app.modules.sites.schemas import SiteResponse

router = APIRouter(prefix="/sites", tags=["Sites"])


@router.get("/current", response_model=SiteResponse)
def get_site_current(current_site: Site = Depends(get_current_site)) -> Site:
    """Return metadata for the currently resolved active site."""
    return current_site
