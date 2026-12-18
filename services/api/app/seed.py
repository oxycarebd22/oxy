"""Idempotent seed data script for local development."""

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import get_password_hash
from app.db.models import (
    Article,
    ArticleStatus,
    ArticleTag,
    Author,
    Category,
    Site,
    SiteStatus,
    Tag,
    User,
    UserRole,
)
from app.db.session import SessionLocal


def seed_database(db: Session, admin_email: str = "admin@example.com") -> None:
    """Populate initial development data if the default site does not exist."""
    existing_site = db.scalar(select(Site).where(Site.site_id == "ai-tech"))
    if existing_site is not None:
        print("Default site 'ai-tech' already exists; skipping seed.")
        return

    site = Site(
        site_id="ai-tech",
        name="Oxy AI & Technology",
        domain="ai-tech.local",
        description="Practical guides on AI engineering, RAG, MCP, and modern software.",
        status=SiteStatus.ACTIVE,
        is_default=True,
    )
    db.add(site)
    db.flush()

    admin_user = User(
        site_id=site.id,
        username="admin",
        email=admin_email,
        hashed_password=get_password_hash("ChangeMeLocalDev123!"),
        full_name="Editorial Admin",
        role=UserRole.ADMIN,
        is_active=True,
        is_verified=True,
    )
    db.add(admin_user)
    db.flush()

    author = Author(
        site_id=site.id,
        user_id=admin_user.id,
        slug="editorial-team",
        name="Oxy Editorial Team",
        bio="Technical writers and engineers covering applied AI systems.",
        is_active=True,
    )
    db.add(author)
    db.flush()

    categories = [
        Category(
            site_id=site.id,
            slug="ai-engineering",
            name="AI Engineering",
            description="Production patterns for LLMs, RAG, and evaluation.",
            display_order=1,
        ),
        Category(
            site_id=site.id,
            slug="mcp-and-agents",
            name="MCP & Agents",
            description="Tool use, Model Context Protocol, and agent architectures.",
            display_order=2,
        ),
        Category(
            site_id=site.id,
            slug="local-ai",
            name="Local AI",
            description="Running open models locally and efficiently.",
            display_order=3,
        ),
    ]
    db.add_all(categories)
    db.flush()

    rag_tag = Tag(site_id=site.id, slug="rag", name="RAG")
    db.add(rag_tag)
    db.flush()

    published_article = Article(
        site_id=site.id,
        author_id=author.id,
        author_user_id=admin_user.id,
        category_id=categories[0].id,
        slug="practical-introduction-to-rag",
        title="A Practical Introduction to Retrieval-Augmented Generation",
        excerpt="How retrieval-augmented generation grounds LLM responses in verified data.",
        content=(
            "# Practical Introduction to RAG\n\n"
            "Retrieval-Augmented Generation (RAG) pairs an embedding index with a "
            "language model so answers stay grounded in current, verifiable documents."
        ),
        content_format="markdown",
        status=ArticleStatus.PUBLISHED,
        word_count=26,
        reading_time_minutes=1,
        is_featured=True,
        published_at=datetime.now(timezone.utc),
        published_by_id=admin_user.id,
    )
    draft_article = Article(
        site_id=site.id,
        author_id=author.id,
        author_user_id=admin_user.id,
        category_id=categories[1].id,
        slug="unpublished-mcp-draft",
        title="Unpublished Draft: MCP Server Checklist",
        excerpt="Internal draft that must not appear on public endpoints.",
        content="Draft content.",
        content_format="markdown",
        status=ArticleStatus.DRAFT,
        word_count=2,
        reading_time_minutes=1,
    )
    db.add_all([published_article, draft_article])
    db.flush()

    db.add(ArticleTag(article_id=published_article.id, tag_id=rag_tag.id))
    db.commit()
    print("Seeded default site 'ai-tech', categories, author, and sample articles.")


def main() -> None:
    with SessionLocal() as db:
        seed_database(db)


if __name__ == "__main__":
    main()
