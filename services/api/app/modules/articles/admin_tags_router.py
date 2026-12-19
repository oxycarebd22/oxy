from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.dependencies.auth import require_editor_or_above
from app.dependencies.pagination import PaginationParams, get_pagination_params
from app.dependencies.site import get_current_site
from app.modules.articles.models import Tag
from app.modules.articles.schemas import TagCreate, TagResponse, TagUpdate
from app.modules.sites.models import Site
from app.schemas.common import PaginatedResponse

router = APIRouter(prefix="/admin/tags", tags=["Admin - Tags"])


@router.get("", response_model=PaginatedResponse[TagResponse])
def list_tags_admin(
    pagination: PaginationParams = Depends(get_pagination_params),
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_editor_or_above),
) -> PaginatedResponse[TagResponse]:
    """List all tags (editor+)."""
    stmt = (
        select(Tag)
        .where(Tag.site_id == current_site.id)
        .order_by(Tag.name.asc())
        .offset(pagination.offset)
        .limit(pagination.page_size)
    )
    count_stmt = select(func.count(Tag.id)).where(Tag.site_id == current_site.id)
    
    total = int(db.scalar(count_stmt) or 0)
    tags = list(db.scalars(stmt).all())
    pages = (total + pagination.page_size - 1) // pagination.page_size if total > 0 else 0

    return PaginatedResponse[TagResponse](
        items=tags,
        total=total,
        page=pagination.page,
        page_size=pagination.page_size,
        pages=pages,
    )


@router.post("", response_model=TagResponse, status_code=status.HTTP_201_CREATED)
def create_tag(
    tag_data: TagCreate,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_editor_or_above),
) -> Tag:
    """Create a new tag (editor+)."""
    existing = db.scalar(
        select(Tag).where(
            Tag.site_id == current_site.id,
            Tag.slug == tag_data.slug,
        )
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Tag with this slug already exists",
        )

    tag = Tag(
        site_id=current_site.id,
        slug=tag_data.slug,
        name=tag_data.name,
        description=tag_data.description,
        color=tag_data.color,
    )
    db.add(tag)
    db.commit()
    db.refresh(tag)
    return tag


@router.get("/{tag_id}", response_model=TagResponse)
def get_tag_admin(
    tag_id: int,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_editor_or_above),
) -> Tag:
    """Get tag by ID (editor+)."""
    tag = db.scalar(
        select(Tag).where(
            Tag.id == tag_id,
            Tag.site_id == current_site.id,
        )
    )
    if not tag:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tag not found",
        )
    return tag


@router.patch("/{tag_id}", response_model=TagResponse)
def update_tag(
    tag_id: int,
    tag_data: TagUpdate,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_editor_or_above),
) -> Tag:
    """Update a tag (editor+)."""
    tag = db.scalar(
        select(Tag).where(
            Tag.id == tag_id,
            Tag.site_id == current_site.id,
        )
    )
    if not tag:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tag not found",
        )

    update_data = tag_data.model_dump(exclude_unset=True)

    if "slug" in update_data:
        existing = db.scalar(
            select(Tag).where(
                Tag.site_id == current_site.id,
                Tag.slug == update_data["slug"],
                Tag.id != tag_id,
            )
        )
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Tag with this slug already exists",
            )

    for field, value in update_data.items():
        setattr(tag, field, value)

    db.commit()
    db.refresh(tag)
    return tag


@router.delete("/{tag_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_tag(
    tag_id: int,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_editor_or_above),
) -> None:
    """Delete a tag (editor+). Only if not used by articles."""
    tag = db.scalar(
        select(Tag).where(
            Tag.id == tag_id,
            Tag.site_id == current_site.id,
        )
    )
    if not tag:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tag not found",
        )

    from app.modules.articles.models import ArticleTag
    has_articles = db.scalar(
        select(ArticleTag.article_id).where(ArticleTag.tag_id == tag_id).limit(1)
    )
    if has_articles:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete tag used by articles",
        )

    db.delete(tag)
    db.commit()