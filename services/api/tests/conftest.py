import os
import platform
from collections.abc import Generator
from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session, sessionmaker

# Ensure settings load cleanly during test collection
os.environ.setdefault("APP_ENV", "test")
os.environ.setdefault("APP_SECRET_KEY", "test-secret-key-for-automated-tests-only-32chars")

# Use localhost on Windows, host.docker.internal in Docker
if platform.system() == "Windows":
    TEST_DB_HOST = "localhost"
else:
    TEST_DB_HOST = "host.docker.internal"

os.environ.setdefault(
    "DATABASE_URL",
    f"postgresql+psycopg://postgres:postgres@{TEST_DB_HOST}:5432/adsense_publishing_test",
)

from app.core.config import settings  # noqa: E402
from app.core.security import clear_token_blacklist, get_password_hash  # noqa: E402
from app.db.session import get_db  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(autouse=True)
def _clear_token_blacklist():
    """Clear token blacklist before each test for isolation."""
    clear_token_blacklist()
    yield
    clear_token_blacklist()


@pytest.fixture(autouse=True)
def _reset_rate_limiter():
    """Reset rate limiter storage before each test for isolation."""
    from app.core.rate_limiter import limiter
    if hasattr(limiter, '_storage') and limiter._storage:
        limiter._storage.storage.clear()
    yield
    if hasattr(limiter, '_storage') and limiter._storage:
        limiter._storage.storage.clear()


from app.db.models import (
    Article, ArticleStatus, Author, Category, Site, SiteStatus, Tag, User, UserRole
)


def _ensure_test_database(test_url_str: str) -> None:
    url = make_url(test_url_str)
    db_name = url.database
    admin_url = url.set(database="postgres")
    admin_engine = create_engine(admin_url, isolation_level="AUTOCOMMIT")
    with admin_engine.connect() as conn:
        # Terminate existing connections to the test database
        conn.execute(
            text("""
                SELECT pg_terminate_backend(pid)
                FROM pg_stat_activity
                WHERE datname = :name AND pid <> pg_backend_pid()
            """),
            {"name": db_name},
        )
        # Drop and recreate
        conn.execute(text(f'DROP DATABASE IF EXISTS "{db_name}"'))
        conn.execute(text(f'CREATE DATABASE "{db_name}"'))
    admin_engine.dispose()


@pytest.fixture(scope="session")
def test_engine():
    _ensure_test_database(settings.DATABASE_URL)
    engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True)
    # Use Alembic to create schema instead of Base.metadata.create_all
    # to ensure all indexes match the migration
    from alembic.config import Config

    from alembic import command
    alembic_cfg = Config("alembic.ini")
    alembic_cfg.set_main_option("sqlalchemy.url", settings.DATABASE_URL)
    command.upgrade(alembic_cfg, "head")
    yield engine
    # Clean up: drop all tables via alembic downgrade
    command.downgrade(alembic_cfg, "base")
    engine.dispose()


@pytest.fixture()
def db_session(test_engine) -> Generator[Session, None, None]:
    connection = test_engine.connect()
    transaction = connection.begin()
    testing_session_local = sessionmaker(bind=connection, autocommit=False, autoflush=False)
    session = testing_session_local()
    try:
        yield session
    finally:
        session.close()
        transaction.rollback()
        connection.close()


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient, None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def setup_site(db_session: Session):
    """Create test site with admin and editor users."""
    site = Site(site_id="test-site", name="Test Site", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
    db_session.add(site)
    db_session.flush()

    admin = User(site_id=site.id, username="admin", email="admin@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.ADMIN, is_active=True)
    editor = User(site_id=site.id, username="editor", email="editor@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.EDITOR, is_active=True)
    author_user = User(site_id=site.id, username="author", email="author@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.AUTHOR, is_active=True)
    db_session.add_all([admin, editor, author_user])
    db_session.commit()

    return {"site": site, "admin": admin, "editor": editor, "author_user": author_user}


@pytest.fixture()
def setup_site_data(db_session: Session):
    """Create test site with author, category, tags for article tests."""
    site = Site(site_id="test-site", name="Test Site", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
    db_session.add(site)
    db_session.flush()

    author = Author(site_id=site.id, slug="test-author", name="Test Author", is_active=True)
    category = Category(site_id=site.id, slug="test-category", name="Test Category", display_order=1, is_active=True)
    tag1 = Tag(site_id=site.id, slug="tag1", name="Tag 1")
    tag2 = Tag(site_id=site.id, slug="tag2", name="Tag 2")
    db_session.add_all([author, category, tag1, tag2])
    db_session.flush()

    # Create admin user
    admin = User(site_id=site.id, username="admin", email="admin@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.ADMIN, is_active=True)
    editor = User(site_id=site.id, username="editor", email="editor@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.EDITOR, is_active=True)
    author_user = User(site_id=site.id, username="author", email="author@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.AUTHOR, is_active=True)
    db_session.add_all([admin, editor, author_user])
    db_session.commit()

    return {
        "site": site,
        "author": author,
        "category": category,
        "tags": [tag1, tag2],
        "admin": admin,
        "editor": editor,
        "author_user": author_user,
    }


@pytest.fixture()
def setup_media_site(db_session: Session):
    """Create test site with media upload dependencies."""
    site = Site(site_id="test-site", name="Test Site", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
    db_session.add(site)
    db_session.flush()

    editor = User(site_id=site.id, username="editor", email="editor@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.EDITOR, is_active=True)
    admin = User(site_id=site.id, username="admin", email="admin@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.ADMIN, is_active=True)
    author = Author(site_id=site.id, slug="author", name="Author", is_active=True)
    category = Category(site_id=site.id, slug="cat", name="Category", display_order=1, is_active=True)
    db_session.add_all([editor, admin, author, category])
    db_session.commit()

    return {"site": site, "editor": editor, "admin": admin, "author": author, "category": category}
