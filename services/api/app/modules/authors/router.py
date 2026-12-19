from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.dependencies.site import get_current_site
from app.modules.authors.models import Author
from app.modules.authors.schemas import AuthorResponse
from app.modules.sites.models import Site

router = APIRouter(prefix="/authors", tags=["Authors"])


@router.get("", response_model=list[AuthorResponse])
def list_authors(
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
) -> list[Author]:
    """List active authors scoped to the current site."""
    stmt = (
        select(Author)
        .where(Author.site_id == current_site.id, Author.is_active.is_(True))
        .order_by(Author.name.asc())
    )
    return list(db.scalars(stmt).all())


@router.get("/{slug}", response_model=AuthorResponse)
def get_author_by_slug(
    slug: str,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
) -> Author:
    """Return an active author profile scoped to the current site."""
    author = db.scalar(
        select(Author).where(
            Author.site_id == current_site.id,
            Author.slug == slug,
            Author.is_active.is_(True),
        )
    )
    if author is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Author not found")
    return author
