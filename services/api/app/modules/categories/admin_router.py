from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.dependencies.auth import require_admin, require_editor_or_above
from app.dependencies.pagination import PaginationParams, get_pagination_params
from app.dependencies.site import get_current_site
from app.modules.categories.models import Category
from app.modules.categories.schemas import CategoryCreate, CategoryResponse, CategoryUpdate
from app.modules.sites.models import Site
from app.schemas.common import PaginatedResponse

router = APIRouter(prefix="/admin/categories", tags=["Admin - Categories"])


@router.get("", response_model=PaginatedResponse[CategoryResponse])
def list_categories_admin(
    pagination: PaginationParams = Depends(get_pagination_params),
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_admin),
) -> PaginatedResponse[CategoryResponse]:
    """List all categories including inactive (admin only)."""
    stmt = (
        select(Category)
        .where(Category.site_id == current_site.id)
        .order_by(Category.display_order.asc(), Category.name.asc())
        .offset(pagination.offset)
        .limit(pagination.page_size)
    )
    count_stmt = select(func.count(Category.id)).where(Category.site_id == current_site.id)
    
    total = int(db.scalar(count_stmt) or 0)
    categories = list(db.scalars(stmt).all())
    pages = (total + pagination.page_size - 1) // pagination.page_size if total > 0 else 0

    return PaginatedResponse[CategoryResponse](
        items=categories,
        total=total,
        page=pagination.page,
        page_size=pagination.page_size,
        pages=pages,
    )


@router.post("", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
def create_category(
    category_data: CategoryCreate,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_editor_or_above),
) -> Category:
    """Create a new category (editor+)."""
    existing = db.scalar(
        select(Category).where(
            Category.site_id == current_site.id,
            Category.slug == category_data.slug,
        )
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Category with this slug already exists",
        )

    parent = None
    if category_data.parent_id:
        parent = db.scalar(
            select(Category).where(
                Category.id == category_data.parent_id,
                Category.site_id == current_site.id,
            )
        )
        if not parent:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Parent category not found",
            )

    category = Category(
        site_id=current_site.id,
        parent_id=category_data.parent_id,
        slug=category_data.slug,
        name=category_data.name,
        description=category_data.description,
        icon=category_data.icon,
        color=category_data.color,
        display_order=category_data.display_order,
        is_active=category_data.is_active,
        meta_title=category_data.meta_title,
        meta_description=category_data.meta_description,
    )
    db.add(category)
    db.commit()
    db.refresh(category)
    return category


@router.get("/{category_id}", response_model=CategoryResponse)
def get_category_admin(
    category_id: int,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_admin),
) -> Category:
    """Get category by ID (admin only)."""
    category = db.scalar(
        select(Category).where(
            Category.id == category_id,
            Category.site_id == current_site.id,
        )
    )
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Category not found",
        )
    return category


@router.patch("/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: int,
    category_data: CategoryUpdate,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_admin),
) -> Category:
    """Update a category (admin only)."""
    category = db.scalar(
        select(Category).where(
            Category.id == category_id,
            Category.site_id == current_site.id,
        )
    )
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Category not found",
        )

    update_data = category_data.model_dump(exclude_unset=True)

    if "slug" in update_data:
        existing = db.scalar(
            select(Category).where(
                Category.site_id == current_site.id,
                Category.slug == update_data["slug"],
                Category.id != category_id,
            )
        )
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Category with this slug already exists",
            )

    if "parent_id" in update_data and update_data["parent_id"]:
        if update_data["parent_id"] == category_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Category cannot be its own parent",
            )
        parent = db.scalar(
            select(Category).where(
                Category.id == update_data["parent_id"],
                Category.site_id == current_site.id,
            )
        )
        if not parent:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Parent category not found",
            )

    for field, value in update_data.items():
        setattr(category, field, value)

    db.commit()
    db.refresh(category)
    return category


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    category_id: int,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_admin),
) -> None:
    """Delete a category (admin only). Only if no articles."""
    category = db.scalar(
        select(Category).where(
            Category.id == category_id,
            Category.site_id == current_site.id,
        )
    )
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Category not found",
        )

    from app.modules.articles.models import Article
    has_articles = db.scalar(
        select(Article.id).where(Article.category_id == category_id).limit(1)
    )
    if has_articles:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete category with articles",
        )

    db.delete(category)
    db.commit()
