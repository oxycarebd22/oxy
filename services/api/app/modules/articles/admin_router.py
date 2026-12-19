from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.db.session import get_db
from app.dependencies.auth import require_admin, require_editor_or_above
from app.dependencies.pagination import PaginationParams, get_pagination_params
from app.dependencies.site import get_current_site
from app.modules.articles.models import Article, ArticleRevision, ArticleStatus, ArticleTag, Tag
from app.modules.articles.schemas import (
    ArticleAdminResponse,
    ArticleCreate,
    ArticleScheduleRequest,
    ArticleStatusTransition,
    ArticleUpdate,
)
from app.modules.audit.service import write_audit_log
from app.modules.authors.models import Author
from app.modules.categories.models import Category
from app.modules.sites.models import Site
from app.schemas.common import PaginatedResponse

router = APIRouter(prefix="/admin/articles", tags=["Admin - Articles"])


def _base_query(site_id: int):
    return (
        select(Article)
        .options(joinedload(Article.author), joinedload(Article.category))
        .where(Article.site_id == site_id)
    )


def _validate_related_objects(
    db: Session,
    site_id: int,
    author_id: int,
    category_id: Optional[int],
    tag_ids: list[int],
) -> tuple[Author, Optional[Category], list[Tag]]:
    """Validate that author, category, and tags exist and belong to the site."""
    author = db.scalar(
        select(Author).where(
            Author.id == author_id,
            Author.site_id == site_id,
            Author.is_active.is_(True),
        )
    )
    if not author:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Author not found or not active",
        )

    category = None
    if category_id:
        category = db.scalar(
            select(Category).where(
                Category.id == category_id,
                Category.site_id == site_id,
                Category.is_active.is_(True),
            )
        )
        if not category:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Category not found or not active",
            )

    tags = []
    if tag_ids:
        tags = list(
            db.scalars(
                select(Tag).where(
                    Tag.site_id == site_id,
                    Tag.id.in_(tag_ids),
                )
            ).all()
        )
        if len(tags) != len(tag_ids):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more tags not found",
            )

    return author, category, tags


@router.get("", response_model=PaginatedResponse[ArticleAdminResponse])
def list_articles_admin(
    status_filter: Optional[ArticleStatus] = Query(default=None, alias="status"),
    category_id: Optional[int] = Query(default=None),
    author_id: Optional[int] = Query(default=None),
    pagination: PaginationParams = Depends(get_pagination_params),
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_editor_or_above),
) -> PaginatedResponse[ArticleAdminResponse]:
    """List all articles (including drafts) for the current site (editor+)."""
    stmt = _base_query(current_site.id)
    count_stmt = select(func.count(Article.id)).where(Article.site_id == current_site.id)

    if status_filter:
        stmt = stmt.where(Article.status == status_filter)
        count_stmt = count_stmt.where(Article.status == status_filter)

    if category_id:
        stmt = stmt.where(Article.category_id == category_id)
        count_stmt = count_stmt.where(Article.category_id == category_id)

    if author_id:
        stmt = stmt.where(Article.author_id == author_id)
        count_stmt = count_stmt.where(Article.author_id == author_id)

    total = int(db.scalar(count_stmt) or 0)
    articles = list(
        db.scalars(
            stmt.order_by(Article.created_at.desc())
            .offset(pagination.offset)
            .limit(pagination.page_size)
        ).all()
    )
    pages = (total + pagination.page_size - 1) // pagination.page_size if total > 0 else 0

    return PaginatedResponse[ArticleAdminResponse](
        items=[ArticleAdminResponse.model_validate(a) for a in articles],
        total=total,
        page=pagination.page,
        page_size=pagination.page_size,
        pages=pages,
    )


@router.post("", response_model=ArticleAdminResponse, status_code=status.HTTP_201_CREATED)
def create_article(
    article_data: ArticleCreate,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    current_user = Depends(require_editor_or_above),
) -> ArticleAdminResponse:
    """Create a new article (editor+)."""
    existing = db.scalar(
        select(Article).where(
            Article.site_id == current_site.id,
            Article.slug == article_data.slug,
        )
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Article with this slug already exists",
        )

    author, category, tags = _validate_related_objects(
        db, current_site.id, article_data.author_id, article_data.category_id, article_data.tag_ids
    )

    article = Article(
        site_id=current_site.id,
        author_id=author.id,
        author_user_id=current_user.id,
        category_id=category.id if category else None,
        slug=article_data.slug,
        title=article_data.title,
        excerpt=article_data.excerpt,
        content=article_data.content,
        content_format=article_data.content_format,
        status=ArticleStatus.DRAFT,
        featured_image_url=str(article_data.featured_image_url) if article_data.featured_image_url else None,
        featured_image_alt=article_data.featured_image_alt,
        meta_title=article_data.meta_title,
        meta_description=article_data.meta_description,
        canonical_url=str(article_data.canonical_url) if article_data.canonical_url else None,
        og_title=article_data.og_title,
        og_description=article_data.og_description,
        og_image_url=str(article_data.og_image_url) if article_data.og_image_url else None,
        twitter_card=article_data.twitter_card,
        twitter_title=article_data.twitter_title,
        twitter_description=article_data.twitter_description,
        twitter_image_url=str(article_data.twitter_image_url) if article_data.twitter_image_url else None,
        schema_type=article_data.schema_type,
        word_count=article_data.word_count,
        reading_time_minutes=article_data.reading_time_minutes,
        is_featured=article_data.is_featured,
        allow_comments=article_data.allow_comments,
    )
    db.add(article)
    db.flush()

    for tag in tags:
        db.add(ArticleTag(article_id=article.id, tag_id=tag.id))

    db.commit()
    db.refresh(article)

    write_audit_log(
        db,
        action="create_article",
        resource_type="article",
        resource_id=article.id,
        site_id=current_site.id,
        user_id=current_user.id,
        changes=f"Created article '{article.title}'",
    )

    return ArticleAdminResponse.model_validate(article)


@router.get("/{article_id}", response_model=ArticleAdminResponse)
def get_article_admin(
    article_id: int,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_editor_or_above),
) -> ArticleAdminResponse:
    """Get article by ID including drafts (editor+)."""
    article = db.scalar(
        _base_query(current_site.id)
        .options(joinedload(Article.author), joinedload(Article.category))
        .where(Article.id == article_id)
    )
    if not article:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Article not found",
        )
    return ArticleAdminResponse.model_validate(article)


@router.patch("/{article_id}", response_model=ArticleAdminResponse)
def update_article(
    article_id: int,
    article_data: ArticleUpdate,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    current_user = Depends(require_editor_or_above),
) -> ArticleAdminResponse:
    """Update an article (editor+). Creates a revision if content changes."""
    article = db.scalar(
        _base_query(current_site.id).where(Article.id == article_id)
    )
    if not article:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Article not found",
        )

    update_data = article_data.model_dump(exclude_unset=True)
    tag_ids = update_data.pop("tag_ids", None)

    if "slug" in update_data:
        existing = db.scalar(
            select(Article).where(
                Article.site_id == current_site.id,
                Article.slug == update_data["slug"],
                Article.id != article_id,
            )
        )
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Article with this slug already exists",
            )

    if "author_id" in update_data and update_data["author_id"]:
        author, _, _ = _validate_related_objects(
            db, current_site.id, update_data["author_id"], None, []
        )
        update_data["author_id"] = author.id

    if "category_id" in update_data and update_data["category_id"]:
        _, category, _ = _validate_related_objects(
            db, current_site.id, article.author_id, update_data["category_id"], []
        )
        update_data["category_id"] = category.id

    content_changed = (
        "content" in update_data and update_data["content"] != article.content
    ) or ("title" in update_data and update_data["title"] != article.title)

    if content_changed:
        revision = ArticleRevision(
            article_id=article.id,
            user_id=current_user.id,
            title=article.title,
            content=article.content,
            excerpt=article.excerpt,
            change_summary="Content updated via admin",
        )
        db.add(revision)

    for field, value in update_data.items():
        if field in ("featured_image_url", "canonical_url", "og_image_url", "twitter_image_url") and value:
            value = str(value)
        setattr(article, field, value)

    if tag_ids is not None:
        _, _, tags = _validate_related_objects(
            db, current_site.id, article.author_id, article.category_id, tag_ids
        )
        db.execute(
            ArticleTag.__table__.delete().where(ArticleTag.article_id == article.id)
        )
        for tag in tags:
            db.add(ArticleTag(article_id=article.id, tag_id=tag.id))

    db.commit()
    db.refresh(article)
    return ArticleAdminResponse.model_validate(article)


@router.post("/{article_id}/submit-review", response_model=ArticleAdminResponse)
def submit_for_review(
    article_id: int,
    transition: ArticleStatusTransition,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    current_user = Depends(require_editor_or_above),
) -> ArticleAdminResponse:
    """Submit article for review (editor+). Draft -> In Review."""
    article = db.scalar(
        _base_query(current_site.id).where(Article.id == article_id)
    )
    if not article:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Article not found",
        )

    if article.status != ArticleStatus.DRAFT:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot submit for review from status {article.status.value}",
        )

    article.status = ArticleStatus.IN_REVIEW
    article.reviewed_at = datetime.now(timezone.utc)
    article.reviewed_by_id = current_user.id

    if transition.change_summary:
        revision = ArticleRevision(
            article_id=article.id,
            user_id=current_user.id,
            title=article.title,
            content=article.content,
            excerpt=article.excerpt,
            change_summary=f"Submitted for review: {transition.change_summary}",
        )
        db.add(revision)

    db.commit()
    db.refresh(article)
    return ArticleAdminResponse.model_validate(article)


@router.post("/{article_id}/approve", response_model=ArticleAdminResponse)
def approve_article(
    article_id: int,
    transition: ArticleStatusTransition,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    current_user = Depends(require_admin),
) -> ArticleAdminResponse:
    """Approve article (admin only). In Review -> Approved."""
    article = db.scalar(
        _base_query(current_site.id).where(Article.id == article_id)
    )
    if not article:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Article not found",
        )

    if article.status != ArticleStatus.IN_REVIEW:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot approve from status {article.status.value}",
        )

    article.status = ArticleStatus.APPROVED
    article.reviewed_at = datetime.now(timezone.utc)
    article.reviewed_by_id = current_user.id

    if transition.change_summary:
        revision = ArticleRevision(
            article_id=article.id,
            user_id=current_user.id,
            title=article.title,
            content=article.content,
            excerpt=article.excerpt,
            change_summary=f"Approved: {transition.change_summary}",
        )
        db.add(revision)

    db.commit()
    db.refresh(article)
    return ArticleAdminResponse.model_validate(article)


@router.post("/{article_id}/publish", response_model=ArticleAdminResponse)
def publish_article(
    article_id: int,
    transition: ArticleStatusTransition,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    current_user = Depends(require_admin),
) -> ArticleAdminResponse:
    """Publish article (admin only). Approved/Scheduled -> Published."""
    article = db.scalar(
        _base_query(current_site.id).where(Article.id == article_id)
    )
    if not article:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Article not found",
        )

    if article.status not in (ArticleStatus.APPROVED, ArticleStatus.SCHEDULED):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot publish from status {article.status.value}",
        )

    article.status = ArticleStatus.PUBLISHED
    article.published_at = datetime.now(timezone.utc)
    article.published_by_id = current_user.id

    if transition.change_summary:
        revision = ArticleRevision(
            article_id=article.id,
            user_id=current_user.id,
            title=article.title,
            content=article.content,
            excerpt=article.excerpt,
            change_summary=f"Published: {transition.change_summary}",
        )
        db.add(revision)

    db.commit()
    db.refresh(article)

    write_audit_log(
        db,
        action="publish_article",
        resource_type="article",
        resource_id=article.id,
        site_id=current_site.id,
        user_id=current_user.id,
        changes=f"Published article '{article.title}'",
    )

    return ArticleAdminResponse.model_validate(article)


@router.post("/{article_id}/archive", response_model=ArticleAdminResponse)
def archive_article(
    article_id: int,
    transition: ArticleStatusTransition,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    current_user = Depends(require_editor_or_above),
) -> ArticleAdminResponse:
    """Archive article (editor+). Published -> Archived."""
    article = db.scalar(
        _base_query(current_site.id).where(Article.id == article_id)
    )
    if not article:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Article not found",
        )

    if article.status != ArticleStatus.PUBLISHED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot archive from status {article.status.value}",
        )

    article.status = ArticleStatus.ARCHIVED

    if transition.change_summary:
        revision = ArticleRevision(
            article_id=article.id,
            user_id=current_user.id,
            title=article.title,
            content=article.content,
            excerpt=article.excerpt,
            change_summary=f"Archived: {transition.change_summary}",
        )
        db.add(revision)

    db.commit()
    db.refresh(article)
    return ArticleAdminResponse.model_validate(article)


@router.post("/{article_id}/reject", response_model=ArticleAdminResponse)
def reject_article(
    article_id: int,
    transition: ArticleStatusTransition,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    current_user = Depends(require_admin),
) -> ArticleAdminResponse:
    """Reject article (admin only). In Review -> Rejected."""
    article = db.scalar(
        _base_query(current_site.id).where(Article.id == article_id)
    )
    if not article:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Article not found",
        )

    if article.status != ArticleStatus.IN_REVIEW:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot reject from status {article.status.value}",
        )

    article.status = ArticleStatus.REJECTED
    article.reviewed_at = datetime.now(timezone.utc)
    article.reviewed_by_id = current_user.id

    if transition.change_summary:
        revision = ArticleRevision(
            article_id=article.id,
            user_id=current_user.id,
            title=article.title,
            content=article.content,
            excerpt=article.excerpt,
            change_summary=f"Rejected: {transition.change_summary}",
        )
        db.add(revision)

    db.commit()
    db.refresh(article)
    return ArticleAdminResponse.model_validate(article)


@router.post("/{article_id}/schedule", response_model=ArticleAdminResponse)
def schedule_article(
    article_id: int,
    request: ArticleScheduleRequest,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    current_user = Depends(require_admin),
) -> ArticleAdminResponse:
    """Schedule article for future publication (admin only). Approved -> Scheduled."""
    scheduled_at = request.scheduled_at
    article = db.scalar(
        _base_query(current_site.id).where(Article.id == article_id)
    )
    if not article:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Article not found",
        )

    if article.status != ArticleStatus.APPROVED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot schedule from status {article.status.value}",
        )

    if scheduled_at <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Scheduled time must be in the future",
        )

    article.status = ArticleStatus.SCHEDULED
    article.scheduled_at = scheduled_at

    db.commit()
    db.refresh(article)
    return ArticleAdminResponse.model_validate(article)


@router.delete("/{article_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_article(
    article_id: int,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    current_user = Depends(require_admin),
) -> None:
    """Delete article (admin only). Only drafts can be deleted."""
    article = db.scalar(
        _base_query(current_site.id).where(Article.id == article_id)
    )
    if not article:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Article not found",
        )

    if article.status != ArticleStatus.DRAFT:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only draft articles can be deleted",
        )

    db.delete(article)
    db.commit()
