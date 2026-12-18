from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.dependencies.site import get_current_site
from app.modules.categories.models import Category
from app.modules.categories.schemas import CategoryResponse
from app.modules.sites.models import Site

router = APIRouter(prefix="/categories", tags=["Categories"])


@router.get("", response_model=list[CategoryResponse])
def list_categories(
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
) -> list[Category]:
    """List active categories scoped to the current site."""
    stmt = (
        select(Category)
        .where(Category.site_id == current_site.id, Category.is_active.is_(True))
        .order_by(Category.display_order.asc(), Category.name.asc())
    )
    return list(db.scalars(stmt).all())
