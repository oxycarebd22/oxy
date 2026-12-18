from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from alembic import command
from alembic.config import Config
from app.core.config import settings
from app.db.models import (
    Article,
    ArticleStatus,
    ArticleTag,
    Author,
    Category,
    Site,
    SiteStatus,
    Tag,
)


def test_alembic_migrations_apply_on_empty_database() -> None:
    """Verify Alembic upgrades cleanly from an empty database and rolls back cleanly."""
    url = make_url(settings.DATABASE_URL).set(database="adsense_migration_check")
    admin_engine = create_engine(url.set(database="postgres"), isolation_level="AUTOCOMMIT")
    with admin_engine.connect() as conn:
        conn.execute(text("DROP DATABASE IF EXISTS adsense_migration_check"))
        conn.execute(text("CREATE DATABASE adsense_migration_check"))

    try:
        alembic_cfg = Config("alembic.ini")
        alembic_cfg.set_main_option("sqlalchemy.url", url.render_as_string(hide_password=False))
        command.upgrade(alembic_cfg, "head")

        check_engine = create_engine(url)
        with check_engine.connect() as conn:
            tables = {
                row[0]
                for row in conn.execute(
                    text("SELECT tablename FROM pg_tables WHERE schemaname = 'public'")
                )
            }
        check_engine.dispose()

        assert {
            "sites",
            "users",
            "authors",
            "categories",
            "articles",
            "article_revisions",
            "tags",
            "article_tags",
            "media",
            "audit_logs",
            "alembic_version",
        }.issubset(tables)
    finally:
        with admin_engine.connect() as conn:
            conn.execute(
                text(
                    "SELECT pg_terminate_backend(pid) FROM pg_stat_activity "
                    "WHERE datname = 'adsense_migration_check' AND pid <> pg_backend_pid()"
                )
            )
            conn.execute(text("DROP DATABASE IF EXISTS adsense_migration_check"))
        admin_engine.dispose()


def _seed_two_sites(db: Session) -> dict:
    site_a = Site(
        site_id="ai-tech",
        name="AI & Tech",
        domain="ai.example.com",
        status=SiteStatus.ACTIVE,
        is_default=True,
    )
    site_b = Site(
        site_id="cybersec",
        name="Defensive Security",
        domain="sec.example.com",
        status=SiteStatus.ACTIVE,
        is_default=False,
    )
    site_inactive = Site(
        site_id="maintenance-site",
        name="Maintenance",
        domain="maint.example.com",
        status=SiteStatus.INACTIVE,
        is_default=False,
    )
    db.add_all([site_a, site_b, site_inactive])
    db.flush()

    author_a = Author(site_id=site_a.id, slug="alice", name="Alice AI", is_active=True)
    author_b = Author(site_id=site_b.id, slug="bob", name="Bob Sec", is_active=True)
    author_inactive = Author(site_id=site_a.id, slug="hidden", name="Hidden", is_active=False)
    db.add_all([author_a, author_b, author_inactive])
    db.flush()

    cat_a = Category(site_id=site_a.id, slug="llms", name="LLMs", display_order=1, is_active=True)
    cat_a_inactive = Category(
        site_id=site_a.id, slug="old", name="Old", display_order=2, is_active=False
    )
    cat_b = Category(site_id=site_b.id, slug="owasp", name="OWASP", display_order=1, is_active=True)
    db.add_all([cat_a, cat_a_inactive, cat_b])
    db.flush()

    tag_a = Tag(site_id=site_a.id, slug="rag", name="RAG")
    db.add(tag_a)
    db.flush()

    now = datetime.now(timezone.utc)
    pub_a = Article(
        site_id=site_a.id,
        author_id=author_a.id,
        category_id=cat_a.id,
        slug="shared-slug",
        title="AI Article Title",
        excerpt="AI excerpt",
        content="AI content body",
        status=ArticleStatus.PUBLISHED,
        is_featured=True,
        published_at=now,
    )
    draft_a = Article(
        site_id=site_a.id,
        author_id=author_a.id,
        category_id=cat_a.id,
        slug="secret-draft",
        title="Secret Draft",
        content="Must not leak",
        status=ArticleStatus.DRAFT,
    )
    review_a = Article(
        site_id=site_a.id,
        author_id=author_a.id,
        category_id=cat_a.id,
        slug="in-review-post",
        title="In Review",
        content="Not published yet",
        status=ArticleStatus.IN_REVIEW,
    )
    pub_b = Article(
        site_id=site_b.id,
        author_id=author_b.id,
        category_id=cat_b.id,
        slug="shared-slug",
        title="Security Article Title",
        excerpt="Sec excerpt",
        content="Sec content body",
        status=ArticleStatus.PUBLISHED,
        published_at=now,
    )
    db.add_all([pub_a, draft_a, review_a, pub_b])
    db.flush()

    db.add(ArticleTag(article_id=pub_a.id, tag_id=tag_a.id))
    db.flush()
    return {"site_a": site_a, "site_b": site_b, "pub_a": pub_a, "pub_b": pub_b}


def test_health_endpoints(client: TestClient) -> None:
    root_resp = client.get("/health")
    assert root_resp.status_code == 200
    assert root_resp.json() == {"healthy": True}

    v1_resp = client.get("/api/v1/health")
    assert v1_resp.status_code == 200
    assert v1_resp.json()["status"] == "ok"
    assert v1_resp.json()["database"] == "ok"


def test_site_resolution_and_isolation(client: TestClient, db_session: Session) -> None:
    _seed_two_sites(db_session)

    # Default site resolution
    resp_default = client.get("/api/v1/sites/current")
    assert resp_default.status_code == 200
    assert resp_default.json()["site_id"] == "ai-tech"

    # Explicit X-Site-Key header
    resp_b = client.get("/api/v1/sites/current", headers={"X-Site-Key": "cybersec"})
    assert resp_b.status_code == 200
    assert resp_b.json()["site_id"] == "cybersec"

    # Explicit X-Site-Domain header
    resp_domain = client.get("/api/v1/sites/current", headers={"X-Site-Domain": "sec.example.com"})
    assert resp_domain.status_code == 200
    assert resp_domain.json()["site_id"] == "cybersec"

    # Unknown or inactive site must 404 (never silently fall back)
    assert (
        client.get("/api/v1/sites/current", headers={"X-Site-Key": "unknown"}).status_code == 404
    )
    assert (
        client.get(
            "/api/v1/sites/current", headers={"X-Site-Key": "maintenance-site"}
        ).status_code
        == 404
    )


def test_categories_and_authors_are_site_scoped(client: TestClient, db_session: Session) -> None:
    _seed_two_sites(db_session)

    cats_a = client.get("/api/v1/categories", headers={"X-Site-Key": "ai-tech"})
    assert cats_a.status_code == 200
    assert [c["slug"] for c in cats_a.json()] == ["llms"]

    cats_b = client.get("/api/v1/categories", headers={"X-Site-Key": "cybersec"})
    assert cats_b.status_code == 200
    assert [c["slug"] for c in cats_b.json()] == ["owasp"]

    assert client.get("/api/v1/authors/alice", headers={"X-Site-Key": "ai-tech"}).status_code == 200
    assert (
        client.get("/api/v1/authors/alice", headers={"X-Site-Key": "cybersec"}).status_code == 404
    )
    assert (
        client.get("/api/v1/authors/hidden", headers={"X-Site-Key": "ai-tech"}).status_code == 404
    )


def test_articles_hide_unpublished_and_isolate_tenants(
    client: TestClient, db_session: Session
) -> None:
    _seed_two_sites(db_session)

    list_a = client.get("/api/v1/articles", headers={"X-Site-Key": "ai-tech"})
    assert list_a.status_code == 200
    payload_a = list_a.json()
    assert payload_a["total"] == 1
    assert payload_a["items"][0]["title"] == "AI Article Title"

    # Drafts and in-review articles must never be visible on public detail endpoints
    assert (
        client.get("/api/v1/articles/secret-draft", headers={"X-Site-Key": "ai-tech"}).status_code
        == 404
    )
    assert (
        client.get(
            "/api/v1/articles/in-review-post", headers={"X-Site-Key": "ai-tech"}
        ).status_code
        == 404
    )

    # Same slug on Site A vs Site B returns each tenant's own article
    detail_a = client.get("/api/v1/articles/shared-slug", headers={"X-Site-Key": "ai-tech"})
    detail_b = client.get("/api/v1/articles/shared-slug", headers={"X-Site-Key": "cybersec"})
    assert detail_a.status_code == 200
    assert detail_b.status_code == 200
    assert detail_a.json()["title"] == "AI Article Title"
    assert [t["slug"] for t in detail_a.json()["tags"]] == ["rag"]
    assert detail_b.json()["title"] == "Security Article Title"
    assert detail_b.json()["tags"] == []

    # Filtering by tag/category/author/featured
    filtered = client.get(
        "/api/v1/articles?category_slug=llms&author_slug=alice&tag_slug=rag&featured=true",
        headers={"X-Site-Key": "ai-tech"},
    )
    assert filtered.status_code == 200
    assert filtered.json()["total"] == 1

    # Bounded pagination validation
    bad_page_size = client.get("/api/v1/articles?page_size=999", headers={"X-Site-Key": "ai-tech"})
    assert bad_page_size.status_code == 422


def test_slug_uniqueness_enforced_per_site(db_session: Session) -> None:
    data = _seed_two_sites(db_session)
    duplicate = Article(
        site_id=data["site_a"].id,
        author_id=data["pub_a"].author_id,
        slug="shared-slug",
        title="Duplicate Slug",
        content="Should fail unique constraint",
        status=ArticleStatus.DRAFT,
    )
    db_session.add(duplicate)
    with pytest.raises(IntegrityError):
        db_session.flush()
    db_session.rollback()
