import math

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.db.session import get_db
from app.dependencies.pagination import PaginationParams, get_pagination_params
from app.dependencies.site import get_current_site
from app.modules.articles.models import Article, ArticleStatus, ArticleTag, Tag
from app.modules.articles.schemas import (
    ArticleDetailResponse,
    ArticleSummaryResponse,
    ArticleTagSummary,
)
from app.modules.authors.models import Author
from app.modules.categories.models import Category
from app.modules.sites.models import Site
from app.schemas.common import PaginatedResponse

router = APIRouter(prefix="/articles", tags=["Articles"])


def _published_base_query(site_id: int):
    return (
        select(Article)
        .options(joinedload(Article.author), joinedload(Article.category))
        .where(
            Article.site_id == site_id,
            Article.status == ArticleStatus.PUBLISHED,
        )
    )


@router.get("", response_model=PaginatedResponse[ArticleSummaryResponse])
def list_articles(
    category_slug: str | None = Query(default=None, max_length=100),
    author_slug: str | None = Query(default=None, max_length=100),
    tag_slug: str | None = Query(default=None, max_length=50),
    featured: bool | None = Query(default=None),
    pagination: PaginationParams = Depends(get_pagination_params),
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
) -> PaginatedResponse[ArticleSummaryResponse]:
    """List published articles scoped to the current site with bounded pagination."""
    stmt = _published_base_query(current_site.id)
    count_stmt = select(func.count(Article.id)).where(
        Article.site_id == current_site.id,
        Article.status == ArticleStatus.PUBLISHED,
    )

    if category_slug:
        stmt = stmt.join(Article.category).where(Category.slug == category_slug)
        count_stmt = count_stmt.join(Article.category).where(Category.slug == category_slug)

    if author_slug:
        stmt = stmt.join(Article.author).where(Author.slug == author_slug)
        count_stmt = count_stmt.join(Article.author).where(Author.slug == author_slug)

    if tag_slug:
        tag_article_ids = (
            select(ArticleTag.article_id)
            .join(Tag, ArticleTag.tag_id == Tag.id)
            .where(Tag.site_id == current_site.id, Tag.slug == tag_slug)
        )
        stmt = stmt.where(Article.id.in_(tag_article_ids))
        count_stmt = count_stmt.where(Article.id.in_(tag_article_ids))

    if featured is not None:
        stmt = stmt.where(Article.is_featured.is_(featured))
        count_stmt = count_stmt.where(Article.is_featured.is_(featured))

    total = int(db.scalar(count_stmt) or 0)
    articles = list(
        db.scalars(
            stmt.order_by(Article.published_at.desc().nullslast(), Article.id.desc())
            .offset(pagination.offset)
            .limit(pagination.page_size)
        ).all()
    )
    pages = math.ceil(total / pagination.page_size) if total > 0 else 0

    return PaginatedResponse[ArticleSummaryResponse](
        items=[ArticleSummaryResponse.model_validate(a) for a in articles],
        total=total,
        page=pagination.page,
        page_size=pagination.page_size,
        pages=pages,
    )


@router.get("/{slug}", response_model=ArticleDetailResponse)
def get_article_by_slug(
    slug: str,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
) -> ArticleDetailResponse:
    """Return a single published article by slug scoped to the current site."""
    article = db.scalar(
        _published_base_query(current_site.id).where(Article.slug == slug)
    )
    if article is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Article not found")

    tags = list(
        db.scalars(
            select(Tag)
            .join(ArticleTag, ArticleTag.tag_id == Tag.id)
            .where(ArticleTag.article_id == article.id)
            .order_by(Tag.name.asc())
        ).all()
    )

    summary = ArticleSummaryResponse.model_validate(article)
    return ArticleDetailResponse(
        **summary.model_dump(),
        content=article.content,
        content_format=article.content_format,
        meta_title=article.meta_title,
        meta_description=article.meta_description,
        canonical_url=article.canonical_url,
        og_title=article.og_title,
        og_description=article.og_description,
        og_image_url=article.og_image_url,
        twitter_card=article.twitter_card,
        twitter_title=article.twitter_title,
        twitter_description=article.twitter_description,
        twitter_image_url=article.twitter_image_url,
        schema_type=article.schema_type,
        allow_comments=article.allow_comments,
        tags=[ArticleTagSummary.model_validate(t) for t in tags],
    )
