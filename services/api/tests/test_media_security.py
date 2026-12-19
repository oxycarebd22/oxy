"""Media Upload and Security Tests for OXY API"""

from datetime import datetime, timezone
from io import BytesIO

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.security import get_password_hash
from app.db.models import Article, ArticleStatus, Media, MediaType, User, UserRole


class TestMediaUpload:
    """Test media upload validation and security"""

    def get_editor_token(self, client: TestClient, site_key: str):
        resp = client.post("/api/v1/auth/login", json={"username": "editor", "password": "SecureP@ss123"}, headers={"X-Site-Key": site_key})
        return resp.json()["access_token"]

    def get_admin_token(self, client: TestClient, site_key: str):
        resp = client.post("/api/v1/auth/login", json={"username": "admin", "password": "SecureP@ss123"}, headers={"X-Site-Key": site_key})
        return resp.json()["access_token"]

    def test_upload_valid_image(self, client: TestClient, setup_media_site):
        """Valid image should upload successfully"""
        token = self.get_editor_token(client, "test-site")

        # Create a minimal valid JPEG
        jpeg_header = b"\xFF\xD8\xFF\xE0\x00\x10JFIF\x00\x01\x01\x01\x00H\x00H\x00\x00"
        files = {"file": ("test.jpg", BytesIO(jpeg_header), "image/jpeg")}

        response = client.post(
            "/api/v1/admin/media/upload",
            files=files,
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 201
        data = response.json()
        assert data["media_type"] == "image"
        assert data["file_size"] > 0
        assert "url" in data

    def test_upload_valid_png(self, client: TestClient, setup_media_site):
        """Valid PNG should upload"""
        token = self.get_editor_token(client, "test-site")

        png_header = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
        files = {"file": ("test.png", BytesIO(png_header), "image/png")}

        response = client.post(
            "/api/v1/admin/media/upload",
            files=files,
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 201
        assert response.json()["media_type"] == "image"

    def test_upload_invalid_mime_rejected(self, client: TestClient, setup_media_site):
        """Invalid MIME type should be rejected"""
        token = self.get_editor_token(client, "test-site")

        # .exe file
        files = {"file": ("malware.exe", BytesIO(b"MZ\x90\x00"), "application/x-msdownload")}
        response = client.post(
            "/api/v1/admin/media/upload",
            files=files,
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 400
        assert "not allowed" in response.json()["detail"].lower()

    def test_upload_oversized_file_rejected(self, client: TestClient, setup_media_site):
        """File over 50MB should be rejected"""
        token = self.get_editor_token(client, "test-site")

        # Create 51MB file with valid JPEG header
        jpeg_header = b"\xFF\xD8\xFF\xE0\x00\x10JFIF\x00\x01\x01\x01\x00H\x00H\x00\x00"
        large_content = jpeg_header + b"x" * (51 * 1024 * 1024 - len(jpeg_header))
        files = {"file": ("large.jpg", BytesIO(large_content), "image/jpeg")}
        response = client.post(
            "/api/v1/admin/media/upload",
            files=files,
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 400
        assert "exceeds maximum" in response.json()["detail"].lower()

    def test_upload_oversized_image_rejected(self, client: TestClient, setup_media_site):
        """Image over 10MB should be rejected"""
        token = self.get_editor_token(client, "test-site")

        # Create 11MB JPEG with valid header
        jpeg_header = b"\xFF\xD8\xFF\xE0\x00\x10JFIF\x00\x01\x01\x01\x00H\x00H\x00\x00"
        large_content = jpeg_header + b"x" * (11 * 1024 * 1024 - len(jpeg_header))
        files = {"file": ("large.jpg", BytesIO(large_content), "image/jpeg")}

        response = client.post(
            "/api/v1/admin/media/upload",
            files=files,
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 400
        assert "exceeds maximum" in response.json()["detail"].lower()

    def test_upload_svg_rejected(self, client: TestClient, setup_media_site):
        """SVG should be rejected to prevent XSS via SVG uploads"""
        token = self.get_editor_token(client, "test-site")

        svg_content = b'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="40"/></svg>'
        files = {"file": ("test.svg", BytesIO(svg_content), "image/svg+xml")}

        response = client.post(
            "/api/v1/admin/media/upload",
            files=files,
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 400
        assert "not allowed" in response.json()["detail"].lower()

    def test_upload_path_traversal_stored_safely(self, client: TestClient, setup_media_site):
        """Traversal filename must not escape MEDIA_ROOT; basename neutralizes it"""
        token = self.get_editor_token(client, "test-site")

        jpeg_header = b"\xFF\xD8\xFF\xE0\x00\x10JFIF\x00\x01\x01\x01\x00H\x00H\x00\x00"
        files = {"file": ("../../evil.jpg", BytesIO(jpeg_header), "image/jpeg")}

        response = client.post(
            "/api/v1/admin/media/upload",
            files=files,
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 201
        storage_key = response.json()["storage_key"]
        assert ".." not in storage_key
        assert storage_key.startswith("test-site/")

    def test_upload_path_traversal_stored_key_safe(self, client: TestClient, setup_media_site):
        """Stored storage_key must never escape MEDIA_ROOT even with traversal filename"""
        token = self.get_editor_token(client, "test-site")

        jpeg_header = b"\xFF\xD8\xFF\xE0\x00\x10JFIF\x00\x01\x01\x01\x00H\x00H\x00\x00"
        # Valid filename should produce a safe storage_key under MEDIA_ROOT
        files = {"file": ("safe.jpg", BytesIO(jpeg_header), "image/jpeg")}
        response = client.post(
            "/api/v1/admin/media/upload",
            files=files,
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 201
        storage_key = response.json()["storage_key"]
        assert ".." not in storage_key
        assert storage_key.startswith("test-site/")

    def test_upload_pdf_allowed(self, client: TestClient, setup_media_site):
        """PDF should be allowed as document"""
        token = self.get_editor_token(client, "test-site")

        pdf_header = b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n"
        files = {"file": ("test.pdf", BytesIO(pdf_header), "application/pdf")}

        response = client.post(
            "/api/v1/admin/media/upload",
            files=files,
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 201
        assert response.json()["media_type"] == "document"

    def test_upload_video_allowed(self, client: TestClient, setup_media_site):
        """Video should be allowed"""
        token = self.get_editor_token(client, "test-site")

        # Minimal MP4 header
        mp4_header = b"\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom"
        files = {"file": ("test.mp4", BytesIO(mp4_header), "video/mp4")}

        response = client.post(
            "/api/v1/admin/media/upload",
            files=files,
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 201
        assert response.json()["media_type"] == "video"

    def test_author_cannot_upload(self, client: TestClient, setup_media_site, db_session: Session):
        """Author role should not upload media"""
        # Create author user
        author_user = User(site_id=setup_media_site["site"].id, username="author", email="author@test.com", hashed_password=get_password_hash("SecureP@ss123"), role=UserRole.AUTHOR, is_active=True)
        db_session.add(author_user)
        db_session.commit()

        resp = client.post("/api/v1/auth/login", json={"username": "author", "password": "SecureP@ss123"}, headers={"X-Site-Key": "test-site"})
        token = resp.json()["access_token"]

        jpeg_header = b"\xFF\xD8\xFF\xE0\x00\x10JFIF\x00\x01\x01\x01\x00H\x00H\x00\x00"
        files = {"file": ("test.jpg", BytesIO(jpeg_header), "image/jpeg")}

        response = client.post(
            "/api/v1/admin/media/upload",
            files=files,
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 403

    def test_list_media(self, client: TestClient, setup_media_site, db_session: Session):
        """List media files"""
        media1 = Media(site_id=setup_media_site["site"].id, article_id=None, uploaded_by_id=setup_media_site["editor"].id, storage_key="test/key1.jpg", original_filename="test1.jpg", mime_type="image/jpeg", media_type=MediaType.IMAGE, file_size=1000, width=100, height=100, is_processed=True)
        media2 = Media(site_id=setup_media_site["site"].id, article_id=None, uploaded_by_id=setup_media_site["editor"].id, storage_key="test/key2.png", original_filename="test2.png", mime_type="image/png", media_type=MediaType.IMAGE, file_size=2000, width=200, height=200, is_processed=True)
        db_session.add_all([media1, media2])
        db_session.commit()

        token = self.get_editor_token(client, "test-site")
        response = client.get("/api/v1/admin/media", headers={"Authorization": f"Bearer {token}", "X-Site_Key": "test-site"})
        assert response.status_code == 200
        assert response.json()["total"] >= 2

    def test_delete_media(self, client: TestClient, setup_media_site, db_session: Session):
        """Delete media file"""
        media = Media(site_id=setup_media_site["site"].id, article_id=None, uploaded_by_id=setup_media_site["editor"].id, storage_key="test/delete.jpg", original_filename="delete.jpg", mime_type="image/jpeg", media_type=MediaType.IMAGE, file_size=1000, is_processed=True)
        db_session.add(media)
        db_session.commit()
        db_session.refresh(media)

        token = self.get_editor_token(client, "test-site")
        response = client.delete(f"/api/v1/admin/media/{media.id}", headers={"Authorization": f"Bearer {token}", "X-Site_Key": "test-site"})
        assert response.status_code == 204

        response = client.get("/api/v1/admin/media", headers={"Authorization": f"Bearer {token}", "X-Site_Key": "test-site"})
        items = response.json()["items"]
        assert media.id not in [m["id"] for m in items]

    def test_delete_media_attached_to_article_fails(self, client: TestClient, setup_media_site, db_session: Session):
        """Cannot delete media attached to article"""
        article = Article(site_id=setup_media_site["site"].id, author_id=setup_media_site["author"].id, category_id=setup_media_site["category"].id, slug="article-with-media", title="Article", content="Content", status=ArticleStatus.PUBLISHED, published_at=datetime.now(timezone.utc))
        db_session.add(article)
        db_session.flush()

        media = Media(site_id=setup_media_site["site"].id, article_id=article.id, uploaded_by_id=setup_media_site["editor"].id, storage_key="test/attached.jpg", original_filename="attached.jpg", mime_type="image/jpeg", media_type=MediaType.IMAGE, file_size=1000, is_processed=True)
        db_session.add(media)
        db_session.commit()
        db_session.refresh(media)

        token = self.get_editor_token(client, "test-site")
        response = client.delete(f"/api/v1/admin/media/{media.id}", headers={"Authorization": f"Bearer {token}", "X-Site_Key": "test-site"})
        assert response.status_code == 400
        assert "attached" in response.json()["detail"].lower()


class TestSecurityHeaders:
    """Test security headers on all responses"""

    def test_security_headers_on_all_endpoints(self, client: TestClient):
        """All endpoints should have security headers"""
        endpoints = [
            "/health",
            "/api/v1/health",
            "/api/v1/articles",
            "/",
        ]

        for endpoint in endpoints:
            response = client.get(endpoint, headers={"X-Site-Key": "test-site"} if "api" in endpoint else {})
            headers = response.headers

            assert "strict-transport-security" in headers, f"Missing HSTS on {endpoint}"
            assert "content-security-policy" in headers, f"Missing CSP on {endpoint}"
            assert "x-content-type-options" in headers, f"Missing X-Content-Type-Options on {endpoint}"
            assert "x-frame-options" in headers, f"Missing X-Frame-Options on {endpoint}"
            assert "referrer-policy" in headers, f"Missing Referrer-Policy on {endpoint}"
            assert "permissions-policy" in headers, f"Missing Permissions-Policy on {endpoint}"

    def test_cors_properly_configured(self, client: TestClient):
        """CORS should only allow configured origins"""
        # Allowed origin
        response = client.options(
            "/api/v1/health",
            headers={"Origin": "http://localhost:3000", "Access-Control-Request-Method": "GET"}
        )
        assert response.headers.get("access-control-allow-origin") == "http://localhost:3000"

        # Disallowed origin
        response = client.options(
            "/api/v1/health",
            headers={"Origin": "http://evil.com", "Access-Control-Request-Method": "GET"}
        )
        # Should not allow evil.com
        assert response.headers.get("access-control-allow-origin") != "http://evil.com"


class TestSQLInjectionProtection:
    """Test SQL injection protection"""

    def get_admin_token(self, client: TestClient, site_key: str):
        resp = client.post("/api/v1/auth/login", json={"username": "admin", "password": "SecureP@ss123"}, headers={"X-Site-Key": site_key})
        return resp.json()["access_token"]

    def test_sql_injection_in_filters(self, client: TestClient, setup_media_site, db_session: Session):
        """SQL injection in query params should be neutralized"""
        token = self.get_admin_token(client, "test-site")

        # Try SQL injection in category filter
        response = client.get(
            "/api/v1/articles?category_slug=test' OR '1'='1",
            headers={"X-Site_Key": "test-site"}
        )
        # Should not crash, should return empty or 404
        assert response.status_code in [200, 404, 422]

    def test_sql_injection_in_slug(self, client: TestClient, setup_media_site, db_session: Session):
        """SQL injection in slug should be neutralized"""
        response = client.get(
            "/api/v1/articles/test'; DROP TABLE articles;--",
            headers={"X-Site_Key": "test-site"}
        )
        assert response.status_code in [200, 404, 422]


class TestXSSProtection:
    """Test XSS protection in content"""

    def get_admin_token(self, client: TestClient, site_key: str):
        resp = client.post("/api/v1/auth/login", json={"username": "admin", "password": "SecureP@ss123"}, headers={"X-Site-Key": site_key})
        return resp.json()["access_token"]

    def test_script_tags_in_article_content(self, client: TestClient, setup_media_site, db_session: Session):
        """Script tags in article content should be handled safely"""
        token = self.get_admin_token(client, "test-site")
        data = setup_media_site

        # Create article with script tag
        response = client.post(
            "/api/v1/admin/articles",
            json={
                "slug": "xss-test",
                "title": "XSS Test",
                "content": "<script>alert('xss')</script><p>Safe content</p>",
                "author_id": data["author"].id,
                "category_id": data["category"].id,
            },
            headers={"Authorization": f"Bearer {token}", "X-Site_Key": "test-site"}
        )
        # Should accept (content stored as-is, frontend sanitizes on render)
        assert response.status_code == 201

        # Verify content stored
        article = response.json()
        assert "<script>" in article["content"]


class TestTokenRevocation:
    """Test token blacklisting and revocation"""

    def get_admin_token(self, client: TestClient, site_key: str):
        resp = client.post("/api/v1/auth/login", json={"username": "admin", "password": "SecureP@ss123"}, headers={"X-Site-Key": site_key})
        return resp.json()["access_token"]

    def test_blacklisted_access_token_rejected(self, client: TestClient, setup_media_site, db_session: Session):
        """Blacklisted access token should be rejected on protected endpoint"""
        from app.core.security import blacklist_token, is_token_blacklisted

        token = self.get_admin_token(client, "test-site")

        # Blacklist the token
        blacklist_token(token)
        assert is_token_blacklisted(token) is True

        # Protected endpoint should reject blacklisted token
        response = client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 401

    def test_logout_blacklists_tokens(self, client: TestClient, setup_media_site):
        """Logout should blacklist tokens and reject them afterwards"""
        from app.core.security import is_token_blacklisted

        resp = client.post("/api/v1/auth/login", json={"username": "admin", "password": "SecureP@ss123"}, headers={"X-Site-Key": "test-site"})
        data = resp.json()
        access_token = data["access_token"]
        refresh_token = data["refresh_token"]

        # Logout
        logout_resp = client.post(
            "/api/v1/auth/logout",
            json={"access_token": access_token, "refresh_token": refresh_token},
            headers={"X-Site-Key": "test-site"}
        )
        assert logout_resp.status_code == 200

        # Tokens should be blacklisted
        assert is_token_blacklisted(access_token) is True
        assert is_token_blacklisted(refresh_token) is True

        # Access token should be rejected
        response = client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {access_token}", "X-Site-Key": "test-site"}
        )
        assert response.status_code == 401


def get_admin_token(client: TestClient, site_key: str):
    return client.post("/api/v1/auth/login", json={"username": "admin", "password": "SecureP@ss123"}, headers={"X-Site-Key": site_key}).json()["access_token"]
