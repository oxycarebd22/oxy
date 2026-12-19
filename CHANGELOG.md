# OXY Changelog

## Unreleased

### Fixed
- Newsletter page now submits to the backend `/api/v1/newsletter` endpoint via the `subscribeNewsletter` service (was posting to a non-existent `/api/newsletter` route).
- Fixed ESLint `react/no-unescaped-entities` errors in `about`, `admin`, `contact`, `faq`, and `not-found` pages (unescaped apostrophes in JSX text).
- Added `.eslintrc.json` so `next lint` runs non-interactively.
- Verified backend imports (sqlalchemy, alembic, psycopg, pydantic_settings), Alembic at head, PostgreSQL health, backend `/health`, and all public API endpoints.
- Verified frontend `tsc --noEmit`, ESLint, and Jest all pass.

### Added
- `docs/PROJECT_AUDIT.md` — current-state audit report
- `docs/REMEDIATION_PLAN.md` — remediation plan and remaining items
- `docs/TEST_REPORT.md` — backend/frontend test results and live integration verification
- `docs/SECURITY_AUDIT.md` — security findings and controls inventory
- `docs/API_INTEGRATION_MAP.md` — frontend-to-backend endpoint mapping
- `docs/DEPLOYMENT_GUIDE.md` — local and production deployment instructions

### Verified
- Backend: 103 tests passed, 1 skipped; `/health` healthy; login → `/auth/me` returns admin
- Frontend: homepage 200; newsletter and contact POST return 201
- Launcher STATUS verified (DB running; backend/frontend process tracking works)
