from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, HttpUrl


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


class ArticleCreate(BaseModel):
    """Admin: Create a new article."""

    author_id: int
    category_id: int | None = None
    slug: str = Field(..., min_length=1, max_length=200)
    title: str = Field(..., min_length=1, max_length=200)
    excerpt: str | None = None
    content: str = Field(..., min_length=1)
    content_format: str = Field(default="markdown", pattern="^(markdown|html)$")
    featured_image_url: HttpUrl | None = None
    featured_image_alt: str | None = Field(default=None, max_length=200)
    meta_title: str | None = Field(default=None, max_length=60)
    meta_description: str | None = Field(default=None, max_length=160)
    canonical_url: HttpUrl | None = None
    og_title: str | None = Field(default=None, max_length=60)
    og_description: str | None = Field(default=None, max_length=160)
    og_image_url: HttpUrl | None = None
    twitter_card: str | None = Field(default=None, pattern="^(summary|summary_large_image)$")
    twitter_title: str | None = Field(default=None, max_length=70)
    twitter_description: str | None = Field(default=None, max_length=200)
    twitter_image_url: HttpUrl | None = None
    schema_type: str = Field(default="Article", max_length=50)
    word_count: int = Field(default=0, ge=0)
    reading_time_minutes: int = Field(default=0, ge=0)
    is_featured: bool = False
    allow_comments: bool = True
    tag_ids: list[int] = []


class ArticleUpdate(BaseModel):
    """Admin: Update an existing article."""

    author_id: int | None = None
    category_id: int | None = None
    slug: str | None = Field(default=None, min_length=1, max_length=200)
    title: str | None = Field(default=None, min_length=1, max_length=200)
    excerpt: str | None = None
    content: str | None = None
    content_format: str | None = Field(default=None, pattern="^(markdown|html)$")
    featured_image_url: HttpUrl | None = None
    featured_image_alt: str | None = Field(default=None, max_length=200)
    meta_title: str | None = Field(default=None, max_length=60)
    meta_description: str | None = Field(default=None, max_length=160)
    canonical_url: HttpUrl | None = None
    og_title: str | None = Field(default=None, max_length=60)
    og_description: str | None = Field(default=None, max_length=160)
    og_image_url: HttpUrl | None = None
    twitter_card: str | None = Field(default=None, pattern="^(summary|summary_large_image)$")
    twitter_title: str | None = Field(default=None, max_length=70)
    twitter_description: str | None = Field(default=None, max_length=200)
    twitter_image_url: HttpUrl | None = None
    schema_type: str | None = Field(default=None, max_length=50)
    word_count: int | None = Field(default=None, ge=0)
    reading_time_minutes: int | None = Field(default=None, ge=0)
    is_featured: bool | None = None
    allow_comments: bool | None = None
    tag_ids: list[int] | None = None


class ArticleAdminResponse(ArticleDetailResponse):
    """Admin article response with all fields including draft/in-review."""

    status: str
    scheduled_at: datetime | None = None
    reviewed_at: datetime | None = None
    reviewed_by_id: int | None = None
    published_at: datetime | None = None
    published_by_id: int | None = None
    created_at: datetime
    updated_at: datetime


class ArticleStatusTransition(BaseModel):
    """Admin: Article status transition request."""

    change_summary: str | None = Field(default=None, max_length=500)


class ArticleScheduleRequest(BaseModel):
    """Admin: Schedule article request."""

    scheduled_at: datetime


class TagCreate(BaseModel):
    """Admin: Create a new tag."""

    slug: str = Field(..., min_length=1, max_length=50)
    name: str = Field(..., min_length=1, max_length=50)
    description: str | None = None
    color: str | None = Field(default=None, pattern="^#[0-9a-fA-F]{6}$")


class TagUpdate(BaseModel):
    """Admin: Update an existing tag."""

    slug: str | None = Field(default=None, min_length=1, max_length=50)
    name: str | None = Field(default=None, min_length=1, max_length=50)
    description: str | None = None
    color: str | None = Field(default=None, pattern="^#[0-9a-fA-F]{6}$")


class TagResponse(BaseModel):
    """Tag response."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    description: str | None = None
    color: str | None = None
