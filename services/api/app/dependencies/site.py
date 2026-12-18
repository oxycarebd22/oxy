from fastapi import Depends, Header, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.modules.sites.models import Site, SiteStatus

_DEFAULT_HOST_FALLBACKS = {"localhost", "127.0.0.1", "testserver"}


def get_current_site(
    request: Request,
    db: Session = Depends(get_db),
    x_site_key: str | None = Header(default=None, alias="X-Site-Key"),
    x_site_domain: str | None = Header(default=None, alias="X-Site-Domain"),
) -> Site:
    """Resolve the active tenant Site from explicit headers, Host header, or default site.

    Explicit site headers (X-Site-Key / X-Site-Domain) never fall back to the default
    site so cross-tenant lookups fail strictly with 404.
    """
    if x_site_key:
        site = db.scalar(
            select(Site).where(Site.site_id == x_site_key, Site.status == SiteStatus.ACTIVE)
        )
        if site is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Site not found")
        return site

    domain_candidate = x_site_domain
    explicit_domain = domain_candidate is not None
    if not domain_candidate:
        host_header = request.headers.get("host", "")
        domain_candidate = host_header.split(":", 1)[0].strip().lower()

    if domain_candidate:
        site = db.scalar(
            select(Site).where(Site.domain == domain_candidate, Site.status == SiteStatus.ACTIVE)
        )
        if site is not None:
            return site
        if explicit_domain or domain_candidate not in _DEFAULT_HOST_FALLBACKS:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Site not found")

    default_site = db.scalar(
        select(Site).where(Site.is_default.is_(True), Site.status == SiteStatus.ACTIVE)
    )
    if default_site is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Site not found")
    return default_site
