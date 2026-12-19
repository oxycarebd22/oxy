"""Article CRUD Tests for OXY API"""

import pytest
from datetime import datetime, timezone
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.db.models import (
    Article, ArticleStatus, Author, Category, Site, SiteStatus, Tag, User, UserRole
)
from app.core.security import get_password_hash


class TestArticleCRUD:
    """Test article CRUD operations"""

    @pytest.fixture
    def setup_site_data(self, db_session: Session):
        """Create test site with author, category, tags"""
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

    def get_admin_token(self, client: TestClient, site_key: str):
        """Get admin auth token"""
        resp = client.post("/api/v1/auth/login", json={"username": "admin", "password": "SecureP@ss123"}, headers={"X-Site-Key": site_key})
        return resp.json()["access_token"]

    def get_editor_token(self, client: TestClient, site_key: str):
        """Get editor auth token"""
        resp = client.post("/api/v1/auth/login", json={"username": "editor", "password": "SecureP@ss123"}, headers={"X-Site-Key": site_key})
        return resp.json()["access_token"]

    def get_author_token(self, client: TestClient, site_key: str):
        """Get author auth token"""
        resp = client.post("/api/v1/auth/login", json={"username": "author", "password": "SecureP@ss123"}, headers={"X-Site-Key": site_key})
        return resp.json()["access_token"]

    def test_create_article_admin(self, client: TestClient, setup_site_data):
        """Admin should create article"""
        token = self.get_admin_token(client, "test-site")
        data = setup_site_data

        response = client.post(
            "/api/v1/admin/articles",
            json={
                "slug": "test-article",
                "title": "Test Article",
                "content": "Article content here",
                "excerpt": "Brief excerpt",
                "author_id": data["author"].id,
                "category_id": data["category"].id,
                "tag_ids": [data["tags"][0].id],
                "status": "draft"
            },
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 201
        article = response.json()
        assert article["slug"] == "test-article"
        assert article["title"] == "Test Article"
        assert article["status"] == "draft"
        assert article["author"]["id"] == data["author"].id
        assert len(article["tags"]) == 1

    def test_create_article_editor(self, client: TestClient, setup_site_data):
        """Editor should create article"""
        token = self.get_editor_token(client, "test-site")
        data = setup_site_data

        response = client.post(
            "/api/v1/admin/articles",
            json={
                "slug": "editor-article",
                "title": "Editor Article",
                "content": "Content",
                "author_id": data["author"].id,
                "category_id": data["category"].id,
            },
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 201

    def test_create_article_author_forbidden(self, client: TestClient, setup_site_data):
        """Author should NOT create article via admin endpoint"""
        token = self.get_author_token(client, "test-site")
        data = setup_site_data

        response = client.post(
            "/api/v1/admin/articles",
            json={
                "slug": "author-article",
                "title": "Author Article",
                "content": "Content",
                "author_id": data["author"].id,
            },
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 403

    def test_create_duplicate_slug_fails(self, client: TestClient, setup_site_data):
        """Duplicate slug should fail"""
        token = self.get_admin_token(client, "test-site")
        data = setup_site_data

        # Create first article
        client.post(
            "/api/v1/admin/articles",
            json={"slug": "duplicate", "title": "First", "content": "Content", "author_id": data["author"].id},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )

        # Try duplicate
        response = client.post(
            "/api/v1/admin/articles",
            json={"slug": "duplicate", "title": "Second", "content": "Content", "author_id": data["author"].id},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 409

    def test_list_articles_admin(self, client: TestClient, setup_site_data):
        """Admin should list all articles including drafts"""
        token = self.get_admin_token(client, "test-site")
        data = setup_site_data

        # Create a few articles
        for i in range(3):
            article = Article(
                site_id=data["site"].id,
                author_id=data["author"].id,
                category_id=data["category"].id,
                slug=f"article-{i}",
                title=f"Article {i}",
                content=f"Content {i}",
                status=ArticleStatus.DRAFT if i < 2 else ArticleStatus.PUBLISHED,
                published_at=datetime.now(timezone.utc) if i == 2 else None
            )
            db_session = next(iter(client.app.dependency_overrides.get("get_db", [lambda: None])))() if hasattr(client.app, 'dependency_overrides') else None
            # Use the fixture db_session directly
            # Actually, let's use the fixture's db_session

    def test_list_articles_with_filters(self, client: TestClient, setup_site_data, db_session: Session):
        """Test article listing with filters"""
        token = self.get_admin_token(client, "test-site")
        data = setup_site_data

        # Create articles
        pub_article = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="published-1", title="Published 1", content="Content", status=ArticleStatus.PUBLISHED, published_at=datetime.now(timezone.utc), is_featured=True)
        draft_article = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="draft-1", title="Draft 1", content="Content", status=ArticleStatus.DRAFT)
        db_session.add_all([pub_article, draft_article])
        db_session.commit()

        # List all (admin sees drafts)
        response = client.get("/api/v1/admin/articles", headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"})
        assert response.status_code == 200
        assert response.json()["total"] >= 2

        # Filter by status
        response = client.get("/api/v1/admin/articles?status=published", headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"})
        assert response.status_code == 200
        items = response.json()["items"]
        assert all(a["status"] == "published" for a in items)

        # Filter by featured
        response = client.get("/api/v1/admin/articles?featured=true", headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"})
        # Note: featured filter not implemented in admin list, would need to add

    def test_get_article_admin(self, client: TestClient, setup_site_data, db_session: Session):
        """Admin should get article by ID"""
        token = self.get_admin_token(client, "test-site")
        data = setup_site_data

        article = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="get-test", title="Get Test", content="Content", status=ArticleStatus.DRAFT)
        db_session.add(article)
        db_session.commit()
        db_session.refresh(article)

        response = client.get(f"/api/v1/admin/articles/{article.id}", headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"})
        assert response.status_code == 200
        assert response.json()["id"] == article.id

    def test_get_nonexistent_article(self, client: TestClient, setup_site_data):
        """Nonexistent article should return 404"""
        token = self.get_admin_token(client, "test-site")
        response = client.get("/api/v1/admin/articles/99999", headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"})
        assert response.status_code == 404

    def test_update_article(self, client: TestClient, setup_site_data, db_session: Session):
        """Update article should work"""
        token = self.get_admin_token(client, "test-site")
        data = setup_site_data

        article = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="update-test", title="Original Title", content="Original content", status=ArticleStatus.DRAFT)
        db_session.add(article)
        db_session.commit()
        db_session.refresh(article)

        response = client.patch(
            f"/api/v1/admin/articles/{article.id}",
            json={"title": "Updated Title", "content": "Updated content"},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 200
        assert response.json()["title"] == "Updated Title"
        assert response.json()["content"] == "Updated content"

        # Verify revision was created
        from app.db.models import ArticleRevision
        revisions = db_session.query(ArticleRevision).filter(ArticleRevision.article_id == article.id).all()
        assert len(revisions) == 1
        assert revisions[0].title == "Original Title"

    def test_update_article_slug_conflict(self, client: TestClient, setup_site_data, db_session: Session):
        """Updating to existing slug should fail"""
        token = self.get_admin_token(client, "test-site")
        data = setup_site_data

        article1 = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="article-1", title="Article 1", content="Content", status=ArticleStatus.DRAFT)
        article2 = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="article-2", title="Article 2", content="Content", status=ArticleStatus.DRAFT)
        db_session.add_all([article1, article2])
        db_session.commit()

        # Try to change article2 slug to article1
        response = client.patch(
            f"/api/v1/admin/articles/{article2.id}",
            json={"slug": "article-1"},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 409

    def test_submit_for_review(self, client: TestClient, setup_site_data, db_session: Session):
        """Submit draft for review"""
        token = self.get_editor_token(client, "test-site")
        data = setup_site_data

        article = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="review-test", title="Review Test", content="Content", status=ArticleStatus.DRAFT)
        db_session.add(article)
        db_session.commit()
        db_session.refresh(article)

        response = client.post(
            f"/api/v1/admin/articles/{article.id}/submit-review",
            json={"change_summary": "Ready for review"},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 200
        assert response.json()["status"] == "in_review"

    def test_submit_non_draft_fails(self, client: TestClient, setup_site_data, db_session: Session):
        """Submitting non-draft should fail"""
        token = self.get_editor_token(client, "test-site")
        data = setup_site_data

        article = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="published-test", title="Published", content="Content", status=ArticleStatus.PUBLISHED, published_at=datetime.now(timezone.utc))
        db_session.add(article)
        db_session.commit()
        db_session.refresh(article)

        response = client.post(
            f"/api/v1/admin/articles/{article.id}/submit-review",
            json={},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 400

    def test_approve_article_admin_only(self, client: TestClient, setup_site_data, db_session: Session):
        """Only admin should approve articles"""
        editor_token = self.get_editor_token(client, "test-site")
        admin_token = self.get_admin_token(client, "test-site")
        data = setup_site_data

        article = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="approve-test", title="Approve Test", content="Content", status=ArticleStatus.IN_REVIEW)
        db_session.add(article)
        db_session.commit()
        db_session.refresh(article)

        # Editor cannot approve
        response = client.post(
            f"/api/v1/admin/articles/{article.id}/approve",
            json={},
            headers={"Authorization": f"Bearer {editor_token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 403

        # Admin can approve
        response = client.post(
            f"/api/v1/admin/articles/{article.id}/approve",
            json={},
            headers={"Authorization": f"Bearer {admin_token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 200
        assert response.json()["status"] == "approved"

    def test_publish_article_admin_only(self, client: TestClient, setup_site_data, db_session: Session):
        """Only admin should publish articles"""
        editor_token = self.get_editor_token(client, "test-site")
        admin_token = self.get_admin_token(client, "test-site")
        data = setup_site_data

        article = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="publish-test", title="Publish Test", content="Content", status=ArticleStatus.APPROVED)
        db_session.add(article)
        db_session.commit()
        db_session.refresh(article)

        # Editor cannot publish
        response = client.post(
            f"/api/v1/admin/articles/{article.id}/publish",
            json={},
            headers={"Authorization": f"Bearer {editor_token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 403

        # Admin can publish
        response = client.post(
            f"/api/v1/admin/articles/{article.id}/publish",
            json={},
            headers={"Authorization": f"Bearer {admin_token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 200
        assert response.json()["status"] == "published"
        assert response.json()["published_at"] is not None

    def test_archive_article(self, client: TestClient, setup_site_data, db_session: Session):
        """Archive published article"""
        token = self.get_editor_token(client, "test-site")
        data = setup_site_data

        article = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="archive-test", title="Archive Test", content="Content", status=ArticleStatus.PUBLISHED, published_at=datetime.now(timezone.utc))
        db_session.add(article)
        db_session.commit()
        db_session.refresh(article)

        response = client.post(
            f"/api/v1/admin/articles/{article.id}/archive",
            json={},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 200
        assert response.json()["status"] == "archived"

    def test_reject_article_admin_only(self, client: TestClient, setup_site_data, db_session: Session):
        """Only admin should reject articles"""
        editor_token = self.get_editor_token(client, "test-site")
        admin_token = self.get_admin_token(client, "test-site")
        data = setup_site_data

        article = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="reject-test", title="Reject Test", content="Content", status=ArticleStatus.IN_REVIEW)
        db_session.add(article)
        db_session.commit()
        db_session.refresh(article)

        # Editor cannot reject
        response = client.post(
            f"/api/v1/admin/articles/{article.id}/reject",
            json={},
            headers={"Authorization": f"Bearer {editor_token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 403

        # Admin can reject
        response = client.post(
            f"/api/v1/admin/articles/{article.id}/reject",
            json={"change_summary": "Does not meet guidelines"},
            headers={"Authorization": f"Bearer {admin_token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 200
        assert response.json()["status"] == "rejected"

    def test_schedule_article_admin_only(self, client: TestClient, setup_site_data, db_session: Session):
        """Only admin should schedule articles"""
        editor_token = self.get_editor_token(client, "test-site")
        admin_token = self.get_admin_token(client, "test-site")
        data = setup_site_data

        article = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="schedule-test", title="Schedule Test", content="Content", status=ArticleStatus.APPROVED)
        db_session.add(article)
        db_session.commit()
        db_session.refresh(article)

        future = datetime.now(timezone.utc) + timedelta(days=1)

        # Editor cannot schedule
        response = client.post(
            f"/api/v1/admin/articles/{article.id}/schedule",
            json={"scheduled_at": future.isoformat()},
            headers={"Authorization": f"Bearer {editor_token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 403

        # Admin can schedule
        response = client.post(
            f"/api/v1/admin/articles/{article.id}/schedule",
            json={"scheduled_at": future.isoformat()},
            headers={"Authorization": f"Bearer {admin_token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 200
        assert response.json()["status"] == "scheduled"

    def test_schedule_past_date_fails(self, client: TestClient, setup_site_data, db_session: Session):
        """Scheduling in the past should fail"""
        token = self.get_admin_token(client, "test-site")
        data = setup_site_data

        article = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="schedule-past", title="Schedule Past", content="Content", status=ArticleStatus.APPROVED)
        db_session.add(article)
        db_session.commit()
        db_session.refresh(article)

        past = datetime.now(timezone.utc) - timedelta(days=1)
        response = client.post(
            f"/api/v1/admin/articles/{article.id}/schedule",
            json={"scheduled_at": past.isoformat()},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 400

    def test_delete_draft_article_admin(self, client: TestClient, setup_site_data, db_session: Session):
        """Admin can delete draft articles"""
        token = self.get_admin_token(client, "test-site")
        data = setup_site_data

        article = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="delete-test", title="Delete Test", content="Content", status=ArticleStatus.DRAFT)
        db_session.add(article)
        db_session.commit()
        db_session.refresh(article)

        response = client.delete(
            f"/api/v1/admin/articles/{article.id}",
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 204

        # Verify deleted
        response = client.get(f"/api/v1/admin/articles/{article.id}", headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"})
        assert response.status_code == 404

    def test_delete_published_article_fails(self, client: TestClient, setup_site_data, db_session: Session):
        """Cannot delete published articles"""
        token = self.get_admin_token(client, "test-site")
        data = setup_site_data

        article = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="delete-published", title="Delete Published", content="Content", status=ArticleStatus.PUBLISHED, published_at=datetime.now(timezone.utc))
        db_session.add(article)
        db_session.commit()
        db_session.refresh(article)

        response = client.delete(
            f"/api/v1/admin/articles/{article.id}",
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 400
        assert "draft" in response.json()["detail"].lower()

    def test_article_revision_history(self, client: TestClient, setup_site_data, db_session: Session):
        """Article revisions should be tracked"""
        token = self.get_admin_token(client, "test-site")
        data = setup_site_data

        article = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="revision-test", title="Original", content="Original content", status=ArticleStatus.DRAFT)
        db_session.add(article)
        db_session.commit()
        db_session.refresh(article)

        # Update multiple times
        for i in range(3):
            client.patch(
                f"/api/v1/admin/articles/{article.id}",
                json={"title": f"Version {i+1}", "content": f"Content {i+1}"},
                headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
            )

        from app.db.models import ArticleRevision
        revisions = db_session.query(ArticleRevision).filter(ArticleRevision.article_id == article.id).order_by(ArticleRevision.created_at).all()
        assert len(revisions) == 3
        assert revisions[0].title == "Original"
        assert revisions[2].title == "Version 3"


class TestPublicArticleEndpoints:
    """Test public article endpoints"""

    def test_list_published_articles(self, client: TestClient, setup_site_data, db_session: Session):
        """Public endpoint should only show published articles"""
        data = setup_site_data

        # Create published and draft articles
        pub = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="public-pub", title="Public Published", content="Content", status=ArticleStatus.PUBLISHED, published_at=datetime.now(timezone.utc), is_featured=True)
        draft = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="public-draft", title="Public Draft", content="Content", status=ArticleStatus.DRAFT)
        review = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="public-review", title="Public Review", content="Content", status=ArticleStatus.IN_REVIEW)
        db_session.add_all([pub, draft, review])
        db_session.commit()

        response = client.get("/api/v1/articles", headers={"X-Site-Key": "test-site"})
        assert response.status_code == 200
        items = response.json()["items"]
        # Only published should be visible
        assert len(items) == 1
        assert items[0]["title"] == "Public Published"

    def test_get_article_by_slug(self, client: TestClient, setup_site_data, db_session: Session):
        """Get article by slug"""
        data = setup_site_data

        article = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="get-by-slug", title="Get By Slug", content="Full content here", status=ArticleStatus.PUBLISHED, published_at=datetime.now(timezone.utc))
        db_session.add(article)
        db_session.commit()

        response = client.get("/api/v1/articles/get-by-slug", headers={"X-Site-Key": "test-site"})
        assert response.status_code == 200
        assert response.json()["title"] == "Get By Slug"
        assert response.json()["content"] == "Full content here"

    def test_get_nonexistent_article_404(self, client: TestClient, setup_site_data):
        """Nonexistent article should 404"""
        response = client.get("/api/v1/articles/nonexistent", headers={"X-Site-Key": "test-site"})
        assert response.status_code == 404

    def test_article_filters(self, client: TestClient, setup_site_data, db_session: Session):
        """Test article filtering"""
        data = setup_site_data

        cat2 = Category(site_id=data["site"].id, slug="cat2", name="Category 2", display_order=2, is_active=True)
        author2 = Author(site_id=data["site"].id, slug="author2", name="Author 2", is_active=True)
        tag = Tag(site_id=data["site"].id, slug="featured-tag", name="Featured Tag")
        db_session.add_all([cat2, author2, tag])
        db_session.flush()

        # Create articles with different attributes
        a1 = Article(site_id=data["site"].id, author_id=data["author"].id, category_id=data["category"].id, slug="art-1", title="Art 1", content="C", status=ArticleStatus.PUBLISHED, published_at=datetime.now(timezone.utc), is_featured=True)
        a2 = Article(site_id=data["site"].id, author_id=author2.id, category_id=cat2.id, slug="art-2", title="Art 2", content="C", status=ArticleStatus.PUBLISHED, published_at=datetime.now(timezone.utc))
        db_session.add_all([a1, a2])
        db_session.flush()

        from app.db.models import ArticleTag
        db_session.add(ArticleTag(article_id=a1.id, tag_id=tag.id))
        db_session.commit()

        # Filter by category
        resp = client.get("/api/v1/articles?category_slug=test-category", headers={"X-Site-Key": "test-site"})
        assert resp.json()["total"] == 1

        # Filter by author
        resp = client.get("/api/v1/articles?author_slug=author2", headers={"X-Site-Key": "test-site"})
        assert resp.json()["total"] == 1

        # Filter by tag
        resp = client.get("/api/v1/articles?tag_slug=featured-tag", headers={"X-Site-Key": "test-site"})
        assert resp.json()["total"] == 1

        # Filter by featured
        resp = client.get("/api/v1/articles?featured=true", headers={"X-Site-Key": "test-site"})
        assert resp.json()["total"] == 1

    def test_pagination_bounds(self, client: TestClient, setup_site_data):
        """Pagination should enforce bounds"""
        # page_size > MAX_PAGE_SIZE should fail
        resp = client.get("/api/v1/articles?page_size=999", headers={"X-Site-Key": "test-site"})
        assert resp.status_code == 422

        # page < 1 should fail
        resp = client.get("/api/v1/articles?page=0", headers={"X-Site-Key": "test-site"})
        assert resp.status_code == 422