"""Category and Author CRUD Tests for OXY API"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.db.models import (
    Article, ArticleStatus, Author, Category, Site, SiteStatus, User, UserRole
)
from app.core.security import get_password_hash


class TestCategoryCRUD:
    """Test category CRUD operations"""

    @pytest.fixture
    def setup_site(self, db_session: Session):
        """Create test site"""
        site = Site(site_id="test-site", name="Test Site", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
        db_session.add(site)
        db_session.flush()

        admin = User(site_id=site.id, username="admin", email="admin@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.ADMIN, is_active=True)
        editor = User(site_id=site.id, username="editor", email="editor@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.EDITOR, is_active=True)
        db_session.add_all([admin, editor])
        db_session.commit()

        return {"site": site, "admin": admin, "editor": editor}

    def get_admin_token(self, client: TestClient, site_key: str):
        resp = client.post("/api/v1/auth/login", json={"username": "admin", "password": "SecureP@ss123"}, headers={"X-Site-Key": site_key})
        return resp.json()["access_token"]

    def get_editor_token(self, client: TestClient, site_key: str):
        resp = client.post("/api/v1/auth/login", json={"username": "editor", "password": "SecureP@ss123"}, headers={"X-Site-Key": site_key})
        return resp.json()["access_token"]

    def test_create_category_admin(self, client: TestClient, setup_site):
        """Admin should create category"""
        token = self.get_admin_token(client, "test-site")

        response = client.post(
            "/api/v1/admin/categories",
            json={"slug": "new-category", "name": "New Category", "description": "Description", "display_order": 1},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 201
        assert response.json()["slug"] == "new-category"

    def test_create_category_editor(self, client: TestClient, setup_site):
        """Editor should create category"""
        token = self.get_editor_token(client, "test-site")

        response = client.post(
            "/api/v1/admin/categories",
            json={"slug": "editor-category", "name": "Editor Category"},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 201

    def test_create_category_duplicate_slug(self, client: TestClient, setup_site, db_session: Session):
        """Duplicate slug should fail"""
        from app.db.models import Category
        cat = Category(site_id=setup_site["site"].id, slug="existing", name="Existing", display_order=1, is_active=True)
        db_session.add(cat)
        db_session.commit()

        token = self.get_admin_token(client, "test-site")
        response = client.post(
            "/api/v1/admin/categories",
            json={"slug": "existing", "name": "Duplicate"},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 409

    def test_list_categories_admin(self, client: TestClient, setup_site, db_session: Session):
        """Admin should list all categories"""
        from app.db.models import Category
        for i in range(3):
            cat = Category(site_id=setup_site["site"].id, slug=f"cat-{i}", name=f"Category {i}", display_order=i, is_active=True if i < 2 else False)
            db_session.add(cat)
        db_session.commit()

        token = self.get_admin_token(client, "test-site")
        response = client.get("/api/v1/admin/categories", headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"})
        assert response.status_code == 200
        assert response.json()["total"] >= 3

    def test_list_categories_public(self, client: TestClient, setup_site, db_session: Session):
        """Public should only see active categories"""
        from app.db.models import Category
        active = Category(site_id=setup_site["site"].id, slug="active", name="Active", display_order=1, is_active=True)
        inactive = Category(site_id=setup_site["site"].id, slug="inactive", name="Inactive", display_order=2, is_active=False)
        db_session.add_all([active, inactive])
        db_session.commit()

        response = client.get("/api/v1/categories", headers={"X-Site-Key": "test-site"})
        assert response.status_code == 200
        items = response.json()
        assert len(items) == 1
        assert items[0]["slug"] == "active"

    def test_get_category_admin(self, client: TestClient, setup_site, db_session: Session):
        """Admin should get category by ID"""
        from app.db.models import Category
        cat = Category(site_id=setup_site["site"].id, slug="get-test", name="Get Test", display_order=1, is_active=True)
        db_session.add(cat)
        db_session.commit()
        db_session.refresh(cat)

        token = self.get_admin_token(client, "test-site")
        response = client.get(f"/api/v1/admin/categories/{cat.id}", headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"})
        assert response.status_code == 200
        assert response.json()["id"] == cat.id

    def test_update_category(self, client: TestClient, setup_site, db_session: Session):
        """Update category"""
        from app.db.models import Category
        cat = Category(site_id=setup_site["site"].id, slug="update-test", name="Original", display_order=1, is_active=True)
        db_session.add(cat)
        db_session.commit()
        db_session.refresh(cat)

        token = self.get_admin_token(client, "test-site")
        response = client.patch(
            f"/api/v1/admin/categories/{cat.id}",
            json={"name": "Updated", "description": "New description"},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 200
        assert response.json()["name"] == "Updated"

    def test_update_category_slug_conflict(self, client: TestClient, setup_site, db_session: Session):
        """Updating to existing slug should fail"""
        from app.db.models import Category
        cat1 = Category(site_id=setup_site["site"].id, slug="cat-1", name="Cat 1", display_order=1, is_active=True)
        cat2 = Category(site_id=setup_site["site"].id, slug="cat-2", name="Cat 2", display_order=2, is_active=True)
        db_session.add_all([cat1, cat2])
        db_session.commit()

        token = self.get_admin_token(client, "test-site")
        response = client.patch(
            f"/api/v1/admin/categories/{cat2.id}",
            json={"slug": "cat-1"},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 409

    def test_delete_category_admin(self, client: TestClient, setup_site, db_session: Session):
        """Admin should delete category"""
        from app.db.models import Category
        cat = Category(site_id=setup_site["site"].id, slug="delete-test", name="Delete Test", display_order=1, is_active=True)
        db_session.add(cat)
        db_session.commit()
        db_session.refresh(cat)

        token = self.get_admin_token(client, "test-site")
        response = client.delete(f"/api/v1/admin/categories/{cat.id}", headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"})
        assert response.status_code == 204

        response = client.get(f"/api/v1/admin/categories/{cat.id}", headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"})
        assert response.status_code == 404

    def test_delete_category_with_articles_fails(self, client: TestClient, setup_site, db_session: Session):
        """Cannot delete category with articles"""
        from app.db.models import Category, Article, Author, ArticleStatus
        cat = Category(site_id=setup_site["site"].id, slug="has-articles", name="Has Articles", display_order=1, is_active=True)
        author = Author(site_id=setup_site["site"].id, slug="author", name="Author", is_active=True)
        db_session.add_all([cat, author])
        db_session.flush()

        article = Article(site_id=setup_site["site"].id, author_id=author.id, category_id=cat.id, slug="article-in-cat", title="Article", content="Content", status=ArticleStatus.PUBLISHED, published_at=datetime.now(timezone.utc))
        db_session.add(article)
        db_session.commit()

        token = self.get_admin_token(client, "test-site")
        response = client.delete(f"/api/v1/admin/categories/{cat.id}", headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"})
        assert response.status_code == 400
        assert "articles" in response.json()["detail"].lower()


class TestAuthorCRUD:
    """Test author CRUD operations"""

    @pytest.fixture
    def setup_site(self, db_session: Session):
        site = Site(site_id="test-site", name="Test Site", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
        db_session.add(site)
        db_session.flush()

        admin = User(site_id=site.id, username="admin", email="admin@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.ADMIN, is_active=True)
        editor = User(site_id=site.id, username="editor", email="editor@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.EDITOR, is_active=True)
        db_session.add_all([admin, editor])
        db_session.commit()

        return {"site": site, "admin": admin, "editor": editor}

    def get_admin_token(self, client: TestClient, site_key: str):
        resp = client.post("/api/v1/auth/login", json={"username": "admin", "password": "SecureP@ss123"}, headers={"X-Site-Key": site_key})
        return resp.json()["access_token"]

    def get_editor_token(self, client: TestClient, site_key: str):
        resp = client.post("/api/v1/auth/login", json={"username": "editor", "password": "SecureP@ss123"}, headers={"X-Site-Key": site_key})
        return resp.json()["access_token"]

    def test_create_author_admin(self, client: TestClient, setup_site):
        """Admin should create author"""
        token = self.get_admin_token(client, "test-site")

        response = client.post(
            "/api/v1/admin/authors",
            json={"slug": "new-author", "name": "New Author", "bio": "Bio", "email": "author@test.com"},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 201
        assert response.json()["slug"] == "new-author"

    def test_create_author_editor(self, client: TestClient, setup_site):
        """Editor should create author"""
        token = self.get_editor_token(client, "test-site")

        response = client.post(
            "/api/v1/admin/authors",
            json={"slug": "editor-author", "name": "Editor Author"},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 201

    def test_create_author_duplicate_slug(self, client: TestClient, setup_site, db_session: Session):
        """Duplicate slug should fail"""
        from app.db.models import Author
        author = Author(site_id=setup_site["site"].id, slug="existing", name="Existing", is_active=True)
        db_session.add(author)
        db_session.commit()

        token = self.get_admin_token(client, "test-site")
        response = client.post(
            "/api/v1/admin/authors",
            json={"slug": "existing", "name": "Duplicate"},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 409

    def test_list_authors_admin(self, client: TestClient, setup_site, db_session: Session):
        """Admin should list all authors"""
        from app.db.models import Author
        for i in range(3):
            author = Author(site_id=setup_site["site"].id, slug=f"author-{i}", name=f"Author {i}", is_active=True if i < 2 else False)
            db_session.add(author)
        db_session.commit()

        token = self.get_admin_token(client, "test-site")
        response = client.get("/api/v1/admin/authors", headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"})
        assert response.status_code == 200
        assert response.json()["total"] >= 3

    def test_list_authors_public(self, client: TestClient, setup_site, db_session: Session):
        """Public should only see active authors"""
        from app.db.models import Author
        active = Author(site_id=setup_site["site"].id, slug="active-author", name="Active", is_active=True)
        inactive = Author(site_id=setup_site["site"].id, slug="inactive-author", name="Inactive", is_active=False)
        db_session.add_all([active, inactive])
        db_session.commit()

        response = client.get("/api/v1/authors", headers={"X-Site-Key": "test-site"})
        assert response.status_code == 200
        items = response.json()
        assert len(items) == 1
        assert items[0]["slug"] == "active-author"

    def test_get_author_by_slug_public(self, client: TestClient, setup_site, db_session: Session):
        """Get author by slug (public endpoint)"""
        from app.db.models import Author
        author = Author(site_id=setup_site["site"].id, slug="get-author", name="Get Author", bio="Bio", is_active=True)
        db_session.add(author)
        db_session.commit()

        response = client.get("/api/v1/authors/get-author", headers={"X-Site-Key": "test-site"})
        assert response.status_code == 200
        assert response.json()["slug"] == "get-author"

    def test_get_inactive_author_404(self, client: TestClient, setup_site, db_session: Session):
        """Inactive author should 404 on public endpoint"""
        from app.db.models import Author
        author = Author(site_id=setup_site["site"].id, slug="inactive-author", name="Inactive", is_active=False)
        db_session.add(author)
        db_session.commit()

        response = client.get("/api/v1/authors/inactive-author", headers={"X-Site-Key": "test-site"})
        assert response.status_code == 404

    def test_update_author(self, client: TestClient, setup_site, db_session: Session):
        """Update author"""
        from app.db.models import Author
        author = Author(site_id=setup_site["site"].id, slug="update-author", name="Original", is_active=True)
        db_session.add(author)
        db_session.commit()
        db_session.refresh(author)

        token = self.get_admin_token(client, "test-site")
        response = client.patch(
            f"/api/v1/admin/authors/{author.id}",
            json={"name": "Updated", "bio": "New bio"},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 200
        assert response.json()["name"] == "Updated"

    def test_delete_author_admin(self, client: TestClient, setup_site, db_session: Session):
        """Admin should delete author"""
        from app.db.models import Author
        author = Author(site_id=setup_site["site"].id, slug="delete-author", name="Delete Author", is_active=True)
        db_session.add(author)
        db_session.commit()
        db_session.refresh(author)

        token = self.get_admin_token(client, "test-site")
        response = client.delete(f"/api/v1/admin/authors/{author.id}", headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"})
        assert response.status_code == 204

        response = client.get(f"/api/v1/admin/authors/{author.id}", headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"})
        assert response.status_code == 404

    def test_delete_author_with_articles_fails(self, client: TestClient, setup_site, db_session: Session):
        """Cannot delete author with articles"""
        from app.db.models import Author, Article, Category, ArticleStatus
        author = Author(site_id=setup_site["site"].id, slug="has-articles", name="Has Articles", is_active=True)
        cat = Category(site_id=setup_site["site"].id, slug="cat", name="Cat", display_order=1, is_active=True)
        db_session.add_all([author, cat])
        db_session.flush()

        article = Article(site_id=setup_site["site"].id, author_id=author.id, category_id=cat.id, slug="article-by-author", title="Article", content="Content", status=ArticleStatus.PUBLISHED, published_at=datetime.now(timezone.utc))
        db_session.add(article)
        db_session.commit()

        token = self.get_admin_token(client, "test-site")
        response = client.delete(f"/api/v1/admin/authors/{author.id}", headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"})
        assert response.status_code == 400
        assert "articles" in response.json()["detail"].lower()


class TestTagCRUD:
    """Test tag CRUD operations"""

    @pytest.fixture
    def setup_site(self, db_session: Session):
        site = Site(site_id="test-site", name="Test Site", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
        db_session.add(site)
        db_session.flush()

        admin = User(site_id=site.id, username="admin", email="admin@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.ADMIN, is_active=True)
        db_session.add(admin)
        db_session.commit()

        return {"site": site, "admin": admin}

    def get_admin_token(self, client: TestClient, site_key: str):
        resp = client.post("/api/v1/auth/login", json={"username": "admin", "password": "SecureP@ss123"}, headers={"X-Site-Key": site_key})
        return resp.json()["access_token"]

    def test_create_tag_admin(self, client: TestClient, setup_site):
        """Admin should create tag"""
        token = self.get_admin_token(client, "test-site")

        response = client.post(
            "/api/v1/admin/tags",
            json={"slug": "new-tag", "name": "New Tag"},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 201
        assert response.json()["slug"] == "new-tag"

    def test_list_tags(self, client: TestClient, setup_site, db_session: Session):
        """List tags"""
        from app.db.models import Tag
        for i in range(3):
            tag = Tag(site_id=setup_site["site"].id, slug=f"tag-{i}", name=f"Tag {i}")
            db_session.add(tag)
        db_session.commit()

        token = self.get_admin_token(client, "test-site")
        response = client.get("/api/v1/admin/tags", headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"})
        assert response.status_code == 200
        assert response.json()["total"] >= 3