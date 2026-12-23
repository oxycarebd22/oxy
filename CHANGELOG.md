# OXY Changelog

## Unreleased

### Fixed
- Newsletter page now submits to the backend `/api/v1/newsletter` endpoint via the `subscribeNewsletter` service (was posting to a non-existent `/api/newsletter` route).
- Fixed ESLint `react/no-unescaped-entities` errors in `about`, `admin`, `contact`, `faq`, and `not-found` pages (unescaped apostrophes in JSX text).
- Added `.eslintrc.json` so `next lint` runs non-interactively.
- **Media upload path traversal:** `storage_key` now uses `sanitize_filename()` (basename + reject path separators/null bytes) with UUID-prefixed keys, preventing `../../` escapes outside `MEDIA_ROOT`.
- **SVG uploads blocked:** `image/svg+xml` and `image/svg` removed from `ALLOWED_MIME_TYPES` to prevent SVG-based XSS.
- **Open redirect:** Login `callbackUrl` validated via `isSafeRedirectUrl()` (only same-origin relative paths allowed).
- **Demo credentials removed:** Login page no longer displays `admin / ChangeMeLocalDev123!`.
- **Config fail-closed in production:** `config.py` now fails startup when `APP_ENV=production` and credentials are weak/default (`validate_production_configuration` model validator).
- **SEO JSON-LD crash (live-testing regression):** `generateArticleJsonLd` threw `TypeError: Cannot read properties of undefined (reading 'length')` when an article had no `tags`. Fixed with null-safe guard `(article.tags?.length ?? 0) > 0` in `src/lib/seo.ts`. Article pages now render with correct Article JSON-LD (`keywords`, `articleSection`).

### Security
- **Redis integration:** New `app/core/redis_client.py` with connection management, retry/timeout, health checks, and graceful in-memory fallback.
- **Persistent token revocation:** Token blacklist backed by Redis (`setex` with TTL) with in-memory fallback (`app/core/security.py`).
- **Distributed rate limiting:** slowapi supports Redis `storage_uri`; set `REDIS_URL=redis://...` for production.
- **Redis health in readiness probe:** `GET /api/v1/health` now reports `redis` status.
- **Redis added to docker-compose:** `infra/docker-compose.yml` now starts `db` and `redis` services.

### Added
- `docs/PROJECT_AUDIT.md` — current-state audit report
- `docs/REMEDIATION_PLAN.md` — remediation plan and remaining items
- `docs/TEST_REPORT.md` — backend/frontend test results and live integration verification
- `docs/SECURITY_AUDIT.md` — security findings and controls inventory
- `docs/API_INTEGRATION_MAP.md` — frontend-to-backend endpoint mapping
- `docs/DEPLOYMENT_GUIDE.md` — local and production deployment instructions (incl. backup/restore, HTTPS/monitoring, credential rotation)

### Verified
- Backend: 107 tests passed, 1 skipped, 0 failed (incl. 4 new security regression tests)
- Frontend: tsc pass, ESLint pass (warnings only), Jest 2 passed
- Launcher STATUS verified (DB running; backend/frontend process tracking works)
