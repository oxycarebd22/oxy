from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.dependencies.auth import require_admin, require_editor_or_above
from app.dependencies.pagination import PaginationParams, get_pagination_params
from app.dependencies.site import get_current_site
from app.modules.authors.models import Author
from app.modules.authors.schemas import AuthorCreate, AuthorResponse, AuthorUpdate
from app.modules.sites.models import Site
from app.schemas.common import PaginatedResponse

router = APIRouter(prefix="/admin/authors", tags=["Admin - Authors"])


@router.get("", response_model=PaginatedResponse[AuthorResponse])
def list_authors_admin(
    pagination: PaginationParams = Depends(get_pagination_params),
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_editor_or_above),
) -> PaginatedResponse[AuthorResponse]:
    """List all authors including inactive (editor+)."""
    stmt = (
        select(Author)
        .where(Author.site_id == current_site.id)
        .order_by(Author.name.asc())
        .offset(pagination.offset)
        .limit(pagination.page_size)
    )
    count_stmt = select(func.count(Author.id)).where(Author.site_id == current_site.id)
    
    total = int(db.scalar(count_stmt) or 0)
    authors = list(db.scalars(stmt).all())
    pages = (total + pagination.page_size - 1) // pagination.page_size if total > 0 else 0

    return PaginatedResponse[AuthorResponse](
        items=authors,
        total=total,
        page=pagination.page,
        page_size=pagination.page_size,
        pages=pages,
    )


@router.post("", response_model=AuthorResponse, status_code=status.HTTP_201_CREATED)
def create_author(
    author_data: AuthorCreate,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_editor_or_above),
) -> Author:
    """Create a new author (editor+)."""
    existing = db.scalar(
        select(Author).where(
            Author.site_id == current_site.id,
            Author.slug == author_data.slug,
        )
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Author with this slug already exists",
        )

    user = None
    if author_data.user_id:
        from app.modules.auth.models import User
        user = db.scalar(
            select(User).where(
                User.id == author_data.user_id,
                User.site_id == current_site.id,
            )
        )
        if not user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="User not found",
            )

    author = Author(
        site_id=current_site.id,
        user_id=author_data.user_id,
        slug=author_data.slug,
        name=author_data.name,
        bio=author_data.bio,
        avatar_url=author_data.avatar_url,
        twitter_url=author_data.twitter_url,
        linkedin_url=author_data.linkedin_url,
        github_url=author_data.github_url,
        website_url=author_data.website_url,
        is_active=author_data.is_active,
    )
    db.add(author)
    db.commit()
    db.refresh(author)
    return author


@router.get("/{author_id}", response_model=AuthorResponse)
def get_author_admin(
    author_id: int,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_admin),
) -> Author:
    """Get author by ID (admin only)."""
    author = db.scalar(
        select(Author).where(
            Author.id == author_id,
            Author.site_id == current_site.id,
        )
    )
    if not author:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Author not found",
        )
    return author


@router.patch("/{author_id}", response_model=AuthorResponse)
def update_author(
    author_id: int,
    author_data: AuthorUpdate,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_admin),
) -> Author:
    """Update an author (admin only)."""
    author = db.scalar(
        select(Author).where(
            Author.id == author_id,
            Author.site_id == current_site.id,
        )
    )
    if not author:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Author not found",
        )

    update_data = author_data.model_dump(exclude_unset=True)

    if "slug" in update_data:
        existing = db.scalar(
            select(Author).where(
                Author.site_id == current_site.id,
                Author.slug == update_data["slug"],
                Author.id != author_id,
            )
        )
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Author with this slug already exists",
            )

    if "user_id" in update_data and update_data["user_id"]:
        from app.modules.auth.models import User
        user = db.scalar(
            select(User).where(
                User.id == update_data["user_id"],
                User.site_id == current_site.id,
            )
        )
        if not user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="User not found",
            )

    for field, value in update_data.items():
        setattr(author, field, value)

    db.commit()
    db.refresh(author)
    return author


@router.delete("/{author_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_author(
    author_id: int,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_admin),
) -> None:
    """Delete an author (admin only). Only if no articles."""
    author = db.scalar(
        select(Author).where(
            Author.id == author_id,
            Author.site_id == current_site.id,
        )
    )
    if not author:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Author not found",
        )

    from app.modules.articles.models import Article
    has_articles = db.scalar(
        select(Article.id).where(Article.author_id == author_id).limit(1)
    )
    if has_articles:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete author with articles",
        )

    db.delete(author)
    db.commit()
