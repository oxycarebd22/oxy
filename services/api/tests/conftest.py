import os
import platform
import tempfile
from collections.abc import Generator

# Set test environment BEFORE any app imports
os.environ.setdefault("APP_ENV", "test")
os.environ.setdefault("APP_SECRET_KEY", "test-secret-key-for-automated-tests-only-32chars")
os.environ.setdefault("REDIS_URL", "memory://")

# Create a temporary SQLite database file for the test session
_temp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_temp_db.close()
TEST_DB_URL = f"sqlite:///{_temp_db.name}"
os.environ.setdefault("DATABASE_URL", TEST_DB_URL)

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import settings  # noqa: E402
from app.core.security import clear_token_blacklist, get_password_hash  # noqa: E402
from app.db.session import get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.db.session import Base
from app.db.models import Author, Category, Site, SiteStatus, Tag, User, UserRole


# Track if setup_database has run
_setup_database_run = False


@pytest.fixture(scope="session", autouse=True)
def setup_database():
    """Create database tables once per test session."""
    global _setup_database_run
    if _setup_database_run:
        print("setup_database already run, skipping")
        # Return a dummy engine
        engine = create_engine(TEST_DB_URL, poolclass=StaticPool, connect_args={"check_same_thread": False})
        yield engine
        return
    
    _setup_database_run = True
    print(f"Setting up database: {TEST_DB_URL}")
    engine = create_engine(TEST_DB_URL, poolclass=StaticPool, connect_args={"check_same_thread": False})
    
    # Check if tables already exist
    from sqlalchemy import inspect
    inspector = inspect(engine)
    tables = inspector.get_table_names()
    print(f"Existing tables: {tables}")
    
    if not tables:
        print("Creating tables...")
        Base.metadata.create_all(bind=engine)
        print("Tables created successfully")
    else:
        print("Tables already exist, skipping create_all")
    
    yield engine
    print("Dropping tables...")
    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    
    # Cleanup temp file
    try:
        os.unlink(_temp_db.name)
    except OSError:
        pass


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
        storage = limiter._storage
        # Handle both memory storage (has .storage dict) and Redis storage
        if hasattr(storage, 'storage') and hasattr(storage.storage, 'clear'):
            storage.storage.clear()
        elif hasattr(storage, 'clear'):
            storage.clear()
    yield
    if hasattr(limiter, '_storage') and limiter._storage:
        storage = limiter._storage
        if hasattr(storage, 'storage') and hasattr(storage.storage, 'clear'):
            storage.storage.clear()
        elif hasattr(storage, 'clear'):
            storage.clear()


@pytest.fixture(scope="session")
def test_engine(setup_database):
    yield setup_database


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