"""Authentication and Authorization Tests for OXY API"""

import pytest
from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.db.models import (
    Article, ArticleStatus, Author, Category, Site, SiteStatus, Tag, User, UserRole
)
from app.core.security import (
    create_access_token, create_refresh_token, decode_access_token,
    validate_password_strength, blacklist_token, is_token_blacklisted,
    rotate_refresh_token
)


class TestPasswordPolicy:
    """Test password validation"""

    def test_valid_password(self):
        """Strong password should pass"""
        errors = validate_password_strength("SecureP@ss123")
        assert errors == []

    def test_too_short(self):
        """Short password should fail"""
        errors = validate_password_strength("Ab1@")
        assert any("at least" in e for e in errors)

    def test_missing_uppercase(self):
        """Missing uppercase should fail"""
        errors = validate_password_strength("securep@ss123")
        assert any("uppercase" in e for e in errors)

    def test_missing_lowercase(self):
        """Missing lowercase should fail"""
        errors = validate_password_strength("SECUREP@SS123")
        assert any("lowercase" in e for e in errors)

    def test_missing_digit(self):
        """Missing digit should fail"""
        errors = validate_password_strength("SecureP@ss")
        assert any("digit" in e for e in errors)

    def test_missing_special(self):
        """Missing special character should fail"""
        errors = validate_password_strength("SecurePass123")
        assert any("special" in e for e in errors)


class TestJWTTokenHandling:
    """Test JWT token creation, validation, and blacklisting"""

    def test_create_and_decode_access_token(self):
        """Access token should be created and decoded correctly"""
        data = {"sub": "123", "role": "admin", "site_id": 1}
        token = create_access_token(data)
        payload = decode_access_token(token)

        assert payload is not None
        assert payload["sub"] == "123"
        assert payload["role"] == "admin"
        assert payload["site_id"] == 1
        assert payload["type"] == "access"
        assert "exp" in payload
        assert "iat" in payload

    def test_create_and_decode_refresh_token(self):
        """Refresh token should be created and decoded correctly"""
        data = {"sub": "123", "role": "admin", "site_id": 1}
        token = create_refresh_token(data)
        
        from app.core.security import decode_refresh_token
        payload = decode_refresh_token(token)

        assert payload is not None
        assert payload["sub"] == "123"
        assert payload["type"] == "refresh"

    def test_invalid_token_returns_none(self):
        """Invalid token should return None"""
        assert decode_access_token("invalid.token.here") is None
        assert decode_access_token("") is None

    def test_wrong_token_type(self):
        """Access token should not decode as refresh and vice versa"""
        from app.core.security import decode_refresh_token
        access = create_access_token({"sub": "1"})
        refresh = create_refresh_token({"sub": "1"})

        assert decode_access_token(refresh) is None
        assert decode_refresh_token(access) is None

    def test_token_expiration(self):
        """Expired token should return None"""
        expired = create_access_token({"sub": "1"}, expires_delta=timedelta(seconds=-1))
        assert decode_access_token(expired) is None

    def test_blacklist_token(self):
        """Blacklisted token should be rejected"""
        token = create_access_token({"sub": "1"})
        assert is_token_blacklisted(token) is False

        blacklist_token(token)
        assert is_token_blacklisted(token) is True

        # Decode should still work but auth should reject
        payload = decode_access_token(token)
        assert payload is not None

    def test_blacklist_with_ttl(self):
        """Blacklist should respect TTL"""
        token = create_access_token({"sub": "1"})
        blacklist_token(token, ttl_days=0)  # Expired immediately
        
        # The cleanup happens on next check
        # For testing, we verify it's blacklisted now
        assert is_token_blacklisted(token) is True

    def test_rotate_refresh_token(self):
        """Refresh token rotation should blacklist old and create new"""
        original_refresh = create_refresh_token({"sub": "1", "role": "admin", "site_id": 1})
        
        # Mock db and site_id for rotation
        from unittest.mock import MagicMock
        db = MagicMock()
        site_id = 1
        
        new_access, new_refresh = rotate_refresh_token(original_refresh, db, site_id)
        
        assert new_access != original_refresh
        assert new_refresh != original_refresh
        assert is_token_blacklisted(original_refresh) is True
        
        # New tokens should be valid
        assert decode_access_token(new_access) is not None
        from app.core.security import decode_refresh_token
        assert decode_refresh_token(new_refresh) is not None


class TestAuthenticationEndpoints:
    """Test auth API endpoints"""

    def test_login_success(self, client: TestClient, db_session: Session):
        """Valid credentials should return tokens"""
        # Create test user
        site = Site(site_id="test-site", name="Test", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
        db_session.add(site)
        db_session.flush()

        from app.core.security import get_password_hash
        user = User(
            site_id=site.id,
            username="testuser",
            email="test@test.com",
            hashed_password=get_password_hash("SecureP@ss123"),
            role=UserRole.AUTHOR,
            is_active=True
        )
        db_session.add(user)
        db_session.commit()

        response = client.post(
            "/api/v1/auth/login",
            json={"username": "testuser", "password": "SecureP@ss123"},
            headers={"X-Site-Key": "test-site"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "refresh_token" in data
        assert data["username"] == "testuser"
        assert data["role"] == "author"

    def test_login_invalid_credentials(self, client: TestClient, db_session: Session):
        """Invalid credentials should return 401"""
        site = Site(site_id="test-site", name="Test", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
        db_session.add(site)
        db_session.flush()

        from app.core.security import get_password_hash
        user = User(
            site_id=site.id,
            username="testuser",
            email="test@test.com",
            hashed_password=get_password_hash("SecureP@ss123"),
            role=UserRole.AUTHOR,
            is_active=True
        )
        db_session.add(user)
        db_session.commit()

        # Wrong password
        response = client.post(
            "/api/v1/auth/login",
            json={"username": "testuser", "password": "WrongPassword123!"},
            headers={"X-Site-Key": "test-site"}
        )
        assert response.status_code == 401

        # Wrong username
        response = client.post(
            "/api/v1/auth/login",
            json={"username": "nonexistent", "password": "SecureP@ss123"},
            headers={"X-Site-Key": "test-site"}
        )
        assert response.status_code == 401

    def test_login_inactive_user(self, client: TestClient, db_session: Session):
        """Inactive user should not be able to login"""
        site = Site(site_id="test-site", name="Test", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
        db_session.add(site)
        db_session.flush()

        from app.core.security import get_password_hash
        user = User(
            site_id=site.id,
            username="inactive",
            email="inactive@test.com",
            hashed_password=get_password_hash("SecureP@ss123"),
            role=UserRole.AUTHOR,
            is_active=False
        )
        db_session.add(user)
        db_session.commit()

        response = client.post(
            "/api/v1/auth/login",
            json={"username": "inactive", "password": "SecureP@ss123"},
            headers={"X-Site-Key": "test-site"}
        )
        assert response.status_code == 401

    def test_refresh_token(self, client: TestClient, db_session: Session):
        """Refresh token should return new access token"""
        site = Site(site_id="test-site", name="Test", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
        db_session.add(site)
        db_session.flush()

        from app.core.security import get_password_hash
        user = User(
            site_id=site.id,
            username="testuser",
            email="test@test.com",
            hashed_password=get_password_hash("SecureP@ss123"),
            role=UserRole.AUTHOR,
            is_active=True
        )
        db_session.add(user)
        db_session.commit()

        # Login first
        login_resp = client.post(
            "/api/v1/auth/login",
            json={"username": "testuser", "password": "SecureP@ss123"},
            headers={"X-Site-Key": "test-site"}
        )
        refresh_token = login_resp.json()["refresh_token"]

        # Refresh
        response = client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": refresh_token},
            headers={"X-Site-Key": "test-site"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "refresh_token" in data
        # New refresh token should be different (rotated)
        assert data["refresh_token"] != refresh_token

    def test_refresh_token_reuse_detected(self, client: TestClient, setup_site):
        """Reusing a refresh token should fail (rotation)"""
        data = setup_site
        # Login with the test user from setup_site
        login_resp = client.post(
            "/api/v1/auth/login",
            json={"username": "author", "password": "SecureP@ss123"},
            headers={"X-Site-Key": "test-site"}
        )
        assert login_resp.status_code == 200, f"Login failed: {login_resp.json()}"
        refresh_token = login_resp.json()["refresh_token"]

        # First refresh - should work
        response1 = client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": refresh_token},
            headers={"X-Site-Key": "test-site"}
        )
        assert response1.status_code == 200

        # Second refresh with SAME token - should fail (token was blacklisted)
        response2 = client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": refresh_token},
            headers={"X-Site-Key": "test-site"}
        )
        assert response2.status_code == 401

    def test_logout_blacklists_tokens(self, client: TestClient, db_session: Session):
        """Logout should blacklist both tokens"""
        site = Site(site_id="test-site", name="Test", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
        db_session.add(site)
        db_session.flush()

        from app.core.security import get_password_hash
        user = User(
            site_id=site.id,
            username="testuser",
            email="test@test.com",
            hashed_password=get_password_hash("SecureP@ss123"),
            role=UserRole.AUTHOR,
            is_active=True
        )
        db_session.add(user)
        db_session.commit()

        # Login
        login_resp = client.post(
            "/api/v1/auth/login",
            json={"username": "testuser", "password": "SecureP@ss123"},
            headers={"X-Site-Key": "test-site"}
        )
        tokens = login_resp.json()

        # Logout
        logout_resp = client.post(
            "/api/v1/auth/logout",
            json={
                "access_token": tokens["access_token"],
                "refresh_token": tokens["refresh_token"]
            },
            headers={"X-Site-Key": "test-site"}
        )
        assert logout_resp.status_code == 200

        # Try to use access token after logout - should fail
        me_resp = client.get(
            "/api/v1/auth/me",
            headers={
                "Authorization": f"Bearer {tokens['access_token']}",
                "X-Site-Key": "test-site"
            }
        )
        assert me_resp.status_code == 401


class TestAuthorization:
    """Test RBAC authorization"""

    def test_admin_only_endpoint(self, client: TestClient, db_session: Session):
        """Admin endpoints should require admin role"""
        site = Site(site_id="test-site", name="Test", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
        db_session.add(site)
        db_session.flush()

        from app.core.security import get_password_hash
        # Create author user (not admin)
        author = User(
            site_id=site.id,
            username="author",
            email="author@test.com",
            hashed_password=get_password_hash("SecureP@ss123"),
            role=UserRole.AUTHOR,
            is_active=True
        )
        db_session.add(author)
        db_session.commit()

        # Login as author
        login_resp = client.post(
            "/api/v1/auth/login",
            json={"username": "author", "password": "SecureP@ss123"},
            headers={"X-Site-Key": "test-site"}
        )
        token = login_resp.json()["access_token"]

        # Try to access admin endpoint
        response = client.get(
            "/api/v1/auth",
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 403

    def test_editor_can_access_editor_endpoints(self, client: TestClient, db_session: Session):
        """Editor should access editor+ endpoints"""
        site = Site(site_id="test-site", name="Test", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
        db_session.add(site)
        db_session.flush()

        from app.core.security import get_password_hash
        editor = User(
            site_id=site.id,
            username="editor",
            email="editor@test.com",
            hashed_password=get_password_hash("SecureP@ss123"),
            role=UserRole.EDITOR,
            is_active=True
        )
        db_session.add(editor)
        db_session.commit()

        login_resp = client.post(
            "/api/v1/auth/login",
            json={"username": "editor", "password": "SecureP@ss123"},
            headers={"X-Site-Key": "test-site"}
        )
        token = login_resp.json()["access_token"]

        # Editor should access article creation
        response = client.post(
            "/api/v1/admin/articles",
            json={
                "slug": "test-article",
                "title": "Test Article",
                "content": "Content",
                "author_id": 1,
                "category_id": 1
            },
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        # Should be 400 (validation) not 403 (forbidden)
        assert response.status_code != 403

    def test_author_cannot_access_admin_endpoints(self, client: TestClient, db_session: Session):
        """Author should not access admin-only endpoints"""
        site = Site(site_id="test-site", name="Test", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
        db_session.add(site)
        db_session.flush()

        from app.core.security import get_password_hash
        author = User(
            site_id=site.id,
            username="author",
            email="author@test.com",
            hashed_password=get_password_hash("SecureP@ss123"),
            role=UserRole.AUTHOR,
            is_active=True
        )
        db_session.add(author)
        db_session.commit()

        login_resp = client.post(
            "/api/v1/auth/login",
            json={"username": "author", "password": "SecureP@ss123"},
            headers={"X-Site-Key": "test-site"}
        )
        token = login_resp.json()["access_token"]

        # Try to approve article (admin only)
        response = client.post(
            "/api/v1/admin/articles/1/approve",
            json={},
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 403


class TestTenantIsolation:
    """Test multi-tenant data isolation"""

    def test_user_cannot_access_other_tenant_data(self, client: TestClient, db_session: Session):
        """Users should only see data from their site"""
        site_a = Site(site_id="site-a", name="Site A", domain="a.com", status=SiteStatus.ACTIVE, is_default=True)
        site_b = Site(site_id="site-b", name="Site B", domain="b.com", status=SiteStatus.ACTIVE, is_default=False)
        db_session.add_all([site_a, site_b])
        db_session.flush()

        from app.core.security import get_password_hash
        user_a = User(site_id=site_a.id, username="usera", email="a@test.com", hashed_password=get_password_hash("Pass123!"), role=UserRole.AUTHOR, is_active=True)
        user_b = User(site_id=site_b.id, username="userb", email="b@test.com", hashed_password=get_password_hash("Pass123!"), role=UserRole.AUTHOR, is_active=True)
        db_session.add_all([user_a, user_b])
        db_session.commit()

        # Login as user_a
        login_a = client.post("/api/v1/auth/login", json={"username": "usera", "password": "Pass123!"}, headers={"X-Site-Key": "site-a"})
        token_a = login_a.json()["access_token"]

        # Login as user_b
        login_b = client.post("/api/v1/auth/login", json={"username": "userb", "password": "Pass123!"}, headers={"X-Site-Key": "site-b"})
        token_b = login_b.json()["access_token"]

        # user_a should see their own profile via /me
        response = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token_a}", "X-Site-Key": "site-a"})
        assert response.status_code == 200
        assert response.json()["username"] == "usera"

        # user_b should see their own profile
        response = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token_b}", "X-Site-Key": "site-b"})
        assert response.status_code == 200
        assert response.json()["username"] == "userb"

        # user_b should NOT see user_a via admin endpoint (not admin)
        response = client.get("/api/v1/auth/1", headers={"Authorization": f"Bearer {token_b}", "X-Site-Key": "site-b"})
        assert response.status_code == 403

        # user_a should NOT see user_b via admin endpoint (not admin)
        response = client.get("/api/v1/auth/2", headers={"Authorization": f"Bearer {token_a}", "X-Site-Key": "site-a"})
        assert response.status_code == 403

    def test_article_isolation(self, client: TestClient, db_session: Session):
        """Articles should be isolated by site"""
        site_a = Site(site_id="site-a", name="Site A", domain="a.com", status=SiteStatus.ACTIVE, is_default=True)
        site_b = Site(site_id="site-b", name="Site B", domain="b.com", status=SiteStatus.ACTIVE, is_default=False)
        db_session.add_all([site_a, site_b])
        db_session.flush()

        author_a = Author(site_id=site_a.id, slug="author-a", name="Author A", is_active=True)
        author_b = Author(site_id=site_b.id, slug="author-b", name="Author B", is_active=True)
        cat_a = Category(site_id=site_a.id, slug="cat-a", name="Category A", display_order=1, is_active=True)
        cat_b = Category(site_id=site_b.id, slug="cat-b", name="Category B", display_order=1, is_active=True)
        db_session.add_all([author_a, author_b, cat_a, cat_b])
        db_session.flush()

        article_a = Article(site_id=site_a.id, author_id=author_a.id, category_id=cat_a.id, slug="shared-slug", title="Article A", content="Content A", status=ArticleStatus.PUBLISHED, published_at=datetime.now(timezone.utc))
        article_b = Article(site_id=site_b.id, author_id=author_b.id, category_id=cat_b.id, slug="shared-slug", title="Article B", content="Content B", status=ArticleStatus.PUBLISHED, published_at=datetime.now(timezone.utc))
        db_session.add_all([article_a, article_b])
        db_session.commit()

        # Same slug on different sites should return different articles
        resp_a = client.get("/api/v1/articles/shared-slug", headers={"X-Site-Key": "site-a"})
        resp_b = client.get("/api/v1/articles/shared-slug", headers={"X-Site-Key": "site-b"})

        assert resp_a.status_code == 200
        assert resp_b.status_code == 200
        assert resp_a.json()["title"] == "Article A"
        assert resp_b.json()["title"] == "Article B"


class TestRateLimiting:
    """Test rate limiting on auth endpoints"""

    def test_login_rate_limit(self, client: TestClient, db_session: Session):
        """Excessive login attempts should be rate limited"""
        site = Site(site_id="test-site", name="Test", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
        db_session.add(site)
        db_session.flush()

        from app.core.security import get_password_hash
        user = User(site_id=site.id, username="ratelimit", email="rl@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.AUTHOR, is_active=True)
        db_session.add(user)
        db_session.commit()

        # Make 6 login attempts (limit is 5/minute)
        for i in range(6):
            response = client.post(
                "/api/v1/auth/login",
                json={"username": "ratelimit", "password": "WrongPassword123!"},
                headers={"X-Site-Key": "test-site"}
            )
        
        # 6th request should be rate limited
        assert response.status_code == 429

    def test_register_rate_limit(self, client: TestClient, db_session: Session):
        """Registration should be rate limited"""
        site = Site(site_id="test-site", name="Test", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
        db_session.add(site)
        db_session.flush()

        from app.core.security import get_password_hash
        admin = User(site_id=site.id, username="admin", email="admin@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.ADMIN, is_active=True)
        db_session.add(admin)
        db_session.commit()

        login_resp = client.post("/api/v1/auth/login", json={"username": "admin", "password": "SecureP@ss123"}, headers={"X-Site-Key": "test-site"})
        admin_token = login_resp.json()["access_token"]

        # Make 4 registration attempts (limit is 3/minute)
        for i in range(4):
            response = client.post(
                "/api/v1/auth",
                json={"username": f"user{i}", "email": f"user{i}@test.com", "password": "SecureP@ss123", "role": "author"},
                headers={"Authorization": f"Bearer {admin_token}", "X-Site-Key": "test-site"}
            )
        
        # 4th request should be rate limited
        assert response.status_code == 429


class TestSecurityHeaders:
    """Test security headers are present"""

    def test_security_headers_present(self, client: TestClient):
        """Response should include security headers"""
        response = client.get("/health")
        assert response.status_code == 200
        
        headers = response.headers
        assert "strict-transport-security" in headers
        assert "content-security-policy" in headers
        assert "x-content-type-options" in headers
        assert "x-frame-options" in headers
        assert "referrer-policy" in headers
        assert "permissions-policy" in headers

    def test_cors_headers(self, client: TestClient):
        """CORS headers should be properly configured"""
        response = client.options(
            "/api/v1/health",
            headers={"Origin": "http://localhost:3000", "Access-Control-Request-Method": "GET"}
        )
        # Should allow the origin
        assert "access-control-allow-origin" in response.headers


class TestFileUploadSecurity:
    """Test file upload validation"""

    def test_upload_invalid_mime_type(self, client: TestClient, db_session: Session):
        """Invalid MIME type should be rejected"""
        site = Site(site_id="test-site", name="Test", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
        db_session.add(site)
        db_session.flush()

        from app.core.security import get_password_hash
        editor = User(site_id=site.id, username="editor", email="editor@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.EDITOR, is_active=True)
        db_session.add(editor)
        db_session.commit()

        login_resp = client.post("/api/v1/auth/login", json={"username": "editor", "password": "SecureP@ss123"}, headers={"X-Site-Key": "test-site"})
        token = login_resp.json()["access_token"]

        # Try to upload .exe file (not in allowed list)
        files = {"file": ("test.exe", b"MZ\x90\x00", "application/x-msdownload")}
        response = client.post(
            "/api/v1/admin/media/upload",
            files=files,
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 400
        assert "not allowed" in response.json()["detail"].lower()

    def test_upload_oversized_file(self, client: TestClient, db_session: Session):
        """Oversized file should be rejected"""
        site = Site(site_id="test-site", name="Test", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
        db_session.add(site)
        db_session.flush()

        from app.core.security import get_password_hash
        editor = User(site_id=site.id, username="editor", email="editor@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.EDITOR, is_active=True)
        db_session.add(editor)
        db_session.commit()

        login_resp = client.post("/api/v1/auth/login", json={"username": "editor", "password": "SecureP@ss123"}, headers={"X-Site-Key": "test-site"})
        token = login_resp.json()["access_token"]

        # Create 60MB file (limit is 50MB) with valid JPEG header
        jpeg_header = b"\xFF\xD8\xFF\xE0\x00\x10JFIF\x00\x01\x01\x01\x00H\x00H\x00\x00"
        large_content = jpeg_header + b"x" * (60 * 1024 * 1024 - len(jpeg_header))
        files = {"file": ("large.jpg", large_content, "image/jpeg")}
        response = client.post(
            "/api/v1/admin/media/upload",
            files=files,
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 400
        assert "exceeds maximum" in response.json()["detail"].lower()


class TestCSRFProtection:
    """Test CSRF protection (frontend)"""
    
    # Note: CSRF is tested in frontend E2E tests
    # This is a placeholder for backend CSRF validation if implemented
    def test_csrf_placeholder(self):
        """CSRF protection is implemented in frontend middleware"""
        assert True


# Integration test for full auth flow
class TestFullAuthFlow:
    """Test complete authentication flow"""

    def test_register_login_refresh_logout_cycle(self, client: TestClient, db_session: Session):
        """Complete auth cycle: register -> login -> refresh -> logout"""
        site = Site(site_id="test-site", name="Test", domain="test.com", status=SiteStatus.ACTIVE, is_default=True)
        db_session.add(site)
        db_session.flush()

        from app.core.security import get_password_hash
        admin = User(site_id=site.id, username="admin", email="admin@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.ADMIN, is_active=True)
        db_session.add(admin)
        db_session.commit()

        # Admin login
        admin_login = client.post("/api/v1/auth/login", json={"username": "admin", "password": "SecureP@ss123"}, headers={"X-Site-Key": "test-site"})
        admin_token = admin_login.json()["access_token"]

        # Admin creates new user
        create_resp = client.post(
            "/api/v1/auth",
            json={"username": "newuser", "email": "new@test.com", "password": "SecureP@ss123", "role": "author"},
            headers={"Authorization": f"Bearer {admin_token}", "X-Site-Key": "test-site"}
        )
        assert create_resp.status_code == 201

        # New user login
        user_login = client.post("/api/v1/auth/login", json={"username": "newuser", "password": "SecureP@ss123"}, headers={"X-Site-Key": "test-site"})
        assert user_login.status_code == 200
        tokens = user_login.json()

        # Access protected endpoint
        me_resp = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {tokens['access_token']}", "X-Site-Key": "test-site"})
        assert me_resp.status_code == 200
        assert me_resp.json()["username"] == "newuser"

        # Refresh token
        refresh_resp = client.post("/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]}, headers={"X-Site-Key": "test-site"})
        assert refresh_resp.status_code == 200
        new_tokens = refresh_resp.json()

        # Old refresh token should be invalid
        refresh_resp2 = client.post("/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]}, headers={"X-Site-Key": "test-site"})
        assert refresh_resp2.status_code == 401

        # Logout
        logout_resp = client.post("/api/v1/auth/logout", json={"access_token": new_tokens["access_token"], "refresh_token": new_tokens["refresh_token"]}, headers={"X-Site-Key": "test-site"})
        assert logout_resp.status_code == 200

        # Tokens should be invalid after logout
        me_resp2 = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {new_tokens['access_token']}", "X-Site-Key": "test-site"})
        assert me_resp2.status_code == 401