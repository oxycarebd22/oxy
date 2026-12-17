# 04 — FastAPI Backend Implementation Plan

## 1. Backend stack

- FastAPI
- Pydantic settings and schemas
- SQLAlchemy 2.x
- Alembic
- PostgreSQL
- Pytest and HTTPX
- Optional Redis/Celery later

Pin compatible dependency versions in a lockfile after selecting the supported Python version.

## 2. Suggested structure

```text
services/api/
  app/
    main.py
    core/
      config.py
      security.py
      logging.py
    db/
      session.py
      base.py
    modules/
      sites/
      auth/
      authors/
      categories/
      articles/
      media/
      seo/
      audit/
    schemas/
    dependencies/
  alembic/
  tests/
  requirements.txt
```

## 3. API versioning

Use `/api/v1`. Return consistent status codes and error formats. Add pagination to collection endpoints.

Initial endpoints:
- `GET /api/v1/health`
- `GET /api/v1/sites/current`
- `GET /api/v1/articles`
- `GET /api/v1/articles/{slug}`
- `GET /api/v1/categories`
- `GET /api/v1/authors/{slug}`
- `POST /api/v1/admin/articles`
- `PATCH /api/v1/admin/articles/{id}`
- `POST /api/v1/admin/articles/{id}/submit-review`
- `POST /api/v1/admin/articles/{id}/publish`

Admin routes require authentication, role authorization and site membership.

## 4. Article lifecycle

`draft -> in_review -> approved -> published`

Optional:
- `scheduled`
- `archived`
- `rejected`

Only an authorized editor/reviewer may approve. Only an authorized publisher may publish. Every state transition should be validated and audited.

## 5. Backend security requirements

- Hash passwords with a modern password hashing algorithm through a maintained library.
- Prefer secure, HttpOnly, SameSite cookies for browser sessions; design CSRF protection for cookie-authenticated state changes.
- Use short-lived access credentials and safe refresh/session rotation if token auth is chosen.
- Validate all request data with Pydantic.
- Use parameterized ORM queries.
- Restrict CORS to known frontend origins.
- Rate-limit login and other abuse-prone endpoints.
- Enforce request size limits.
- Validate uploaded file type, size and content; do not trust file extensions.
- Prevent server-side request forgery in any URL-fetching feature.
- Keep secrets in environment variables or a secret manager.
- Add audit logs for privileged actions.

## 6. Testing

Test:
- Health endpoint.
- Article create/read/update.
- Invalid payloads.
- Drafts not publicly visible.
- Published article visible only on correct site.
- Site A editor cannot access Site B content.
- Unauthorized user cannot publish.
- Slug uniqueness per site.
- Pagination and filtering.
- File upload validation.

## 7. Background work

Do not add a queue just because it is in the architecture diagram. Add it when you need reliable scheduled publishing, image processing, email notifications or sitemap regeneration. Background jobs must be idempotent and observable.
