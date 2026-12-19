import enum
from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Integer, String, Text, UniqueConstraint
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base
from app.db.base import TimestampMixin


class ArticleStatus(str, enum.Enum):
    DRAFT = "draft"
    IN_REVIEW = "in_review"
    APPROVED = "approved"
    PUBLISHED = "published"
    SCHEDULED = "scheduled"
    ARCHIVED = "archived"
    REJECTED = "rejected"


class Article(Base, TimestampMixin):
    __tablename__ = "articles"
    __table_args__ = (
        UniqueConstraint("site_id", "slug", name="uq_articles_site_slug"),
        Index("ix_articles_site_id", "site_id"),
        Index("ix_articles_status", "status"),
        Index("ix_articles_published_at", "published_at"),
        Index("ix_articles_author_id", "author_id"),
        Index("ix_articles_category_id", "category_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    site_id: Mapped[int] = mapped_column(ForeignKey("sites.id", ondelete="CASCADE"), nullable=False, index=True)
    author_id: Mapped[int] = mapped_column(ForeignKey("authors.id", ondelete="RESTRICT"), nullable=False, index=True)
    author_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    category_id: Mapped[int | None] = mapped_column(ForeignKey("categories.id", ondelete="SET NULL"), nullable=True, index=True)
    slug: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    excerpt: Mapped[str | None] = mapped_column(Text, nullable=True)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    content_format: Mapped[str] = mapped_column(String(20), default="markdown", nullable=False)
    status: Mapped[ArticleStatus] = mapped_column(
        SQLEnum(ArticleStatus),
        default=ArticleStatus.DRAFT,
        nullable=False,
        index=True
    )
    featured_image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    featured_image_alt: Mapped[str | None] = mapped_column(String(200), nullable=True)
    meta_title: Mapped[str | None] = mapped_column(String(60), nullable=True)
    meta_description: Mapped[str | None] = mapped_column(String(160), nullable=True)
    canonical_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    og_title: Mapped[str | None] = mapped_column(String(60), nullable=True)
    og_description: Mapped[str | None] = mapped_column(String(160), nullable=True)
    og_image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    twitter_card: Mapped[str | None] = mapped_column(String(20), nullable=True)
    twitter_title: Mapped[str | None] = mapped_column(String(70), nullable=True)
    twitter_description: Mapped[str | None] = mapped_column(String(200), nullable=True)
    twitter_image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    schema_type: Mapped[str] = mapped_column(String(50), default="Article", nullable=False)
    word_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    reading_time_minutes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    allow_comments: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    view_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, index=True)
    scheduled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    reviewed_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    published_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    site: Mapped["Site"] = relationship(back_populates="articles")
    author: Mapped["Author"] = relationship(back_populates="articles")
    author_user: Mapped["User | None"] = relationship(
        back_populates="articles", foreign_keys=[author_user_id]
    )
    category: Mapped["Category | None"] = relationship(back_populates="articles")
    reviewer: Mapped["User | None"] = relationship(foreign_keys=[reviewed_by_id])
    publisher: Mapped["User | None"] = relationship(foreign_keys=[published_by_id])
    tags: Mapped[list["ArticleTag"]] = relationship(back_populates="article", lazy="dynamic")
    media: Mapped[list["Media"]] = relationship(back_populates="article", lazy="dynamic")
    revisions: Mapped[list["ArticleRevision"]] = relationship(back_populates="article", lazy="dynamic")


class ArticleRevision(Base, TimestampMixin):
    __tablename__ = "article_revisions"
    __table_args__ = (
        Index("ix_article_revisions_article_id", "article_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    article_id: Mapped[int] = mapped_column(ForeignKey("articles.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    excerpt: Mapped[str | None] = mapped_column(Text, nullable=True)
    change_summary: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # Relationships
    article: Mapped["Article"] = relationship(back_populates="revisions")
    user: Mapped["User | None"] = relationship()


class Tag(Base, TimestampMixin):
    __tablename__ = "tags"
    __table_args__ = (
        UniqueConstraint("site_id", "slug", name="uq_tags_site_slug"),
        Index("ix_tags_site_id", "site_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    site_id: Mapped[int] = mapped_column(ForeignKey("sites.id", ondelete="CASCADE"), nullable=False, index=True)
    slug: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    color: Mapped[str | None] = mapped_column(String(7), nullable=True)

    # Relationships
    site: Mapped["Site"] = relationship()
    articles: Mapped[list["ArticleTag"]] = relationship(back_populates="tag", lazy="dynamic")


class ArticleTag(Base):
    __tablename__ = "article_tags"
    __table_args__ = (
        UniqueConstraint("article_id", "tag_id", name="uq_article_tags"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    article_id: Mapped[int] = mapped_column(ForeignKey("articles.id", ondelete="CASCADE"), nullable=False)
    tag_id: Mapped[int] = mapped_column(ForeignKey("tags.id", ondelete="CASCADE"), nullable=False)

    # Relationships
    article: Mapped["Article"] = relationship(back_populates="tags")
    tag: Mapped["Tag"] = relationship(back_populates="articles")

    # Computed properties for serialization
    @property
    def slug(self) -> str:
        return self.tag.slug if self.tag else ""

    @property
    def name(self) -> str:
        return self.tag.name if self.tag else ""

    @property
    def color(self) -> str | None:
        return self.tag.color if self.tag else None
