from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ArticleAuthorSummary(BaseModel):
    """Minimal author info embedded in article responses."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    avatar_url: str | None = None


class ArticleCategorySummary(BaseModel):
    """Minimal category info embedded in article responses."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str


class ArticleTagSummary(BaseModel):
    """Minimal tag info embedded in article responses."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    color: str | None = None


class ArticleSummaryResponse(BaseModel):
    """Public article list item (without full body content)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    title: str
    excerpt: str | None = None
    featured_image_url: str | None = None
    featured_image_alt: str | None = None
    word_count: int
    reading_time_minutes: int
    is_featured: bool
    published_at: datetime | None = None
    updated_at: datetime
    author: ArticleAuthorSummary
    category: ArticleCategorySummary | None = None


class ArticleDetailResponse(ArticleSummaryResponse):
    """Full public article detail including body and SEO metadata."""

    content: str
    content_format: str
    meta_title: str | None = None
    meta_description: str | None = None
    canonical_url: str | None = None
    og_title: str | None = None
    og_description: str | None = None
    og_image_url: str | None = None
    twitter_card: str | None = None
    twitter_title: str | None = None
    twitter_description: str | None = None
    twitter_image_url: str | None = None
    schema_type: str
    allow_comments: bool
    tags: list[ArticleTagSummary] = []
