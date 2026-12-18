from dataclasses import dataclass

from fastapi import Query

from app.core.config import settings


@dataclass(frozen=True)
class PaginationParams:
    """Validated bounded pagination parameters."""

    page: int
    page_size: int

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size


def get_pagination_params(
    page: int = Query(default=1, ge=1, description="1-based page number"),
    page_size: int = Query(
        default=settings.DEFAULT_PAGE_SIZE,
        ge=1,
        le=settings.MAX_PAGE_SIZE,
        description="Items per page",
    ),
) -> PaginationParams:
    """FastAPI dependency enforcing bounded pagination."""
    return PaginationParams(page=page, page_size=page_size)
