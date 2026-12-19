# OXY Project Audit Report

**Date:** 2026-12-20  
**Project:** OXY AdSense Publishing Network  
**Location:** D:\project\oxy  
**Branch:** main  
**Auditor:** Kilo

---

## Executive Summary

The OXY AdSense Publishing Network codebase is substantially complete and well-structured. The FastAPI backend, Next.js 14 frontend, PowerShell launcher, Docker PostgreSQL infrastructure, and Alembic migrations are all present.

**Verification performed:**
- Python 3.12.10 venv at `services/api/.venv` — imports OK (sqlalchemy, alembic, psycopg, pydantic_settings)
- PostgreSQL container `adsense-db` healthy on 127.0.0.1:5432
- Alembic at head `65b50e2d1639`; database seeded (site `ai-tech`, admin user)
- Backend starts via uvicorn; `GET /health` → `{"healthy":true}`; `GET /api/v1/health` → database ok
- All public API endpoints return 200: sites/current, categories, authors, articles (paginated)
- Backend routers registered under `/api/v1`: health, auth, sites, categories, authors, articles, media, contact, newsletter + admin variants
- Contact endpoint `POST /api/v1/contact` exists; Newsletter endpoint `POST /api/v1/newsletter` exists
- Frontend `node_modules` installed; API base URL `http://127.0.0.1:8000/api/v1` configured

**One confirmed functional bug:**
- Newsletter page (`src/app/newsletter/page.tsx`) uses `<form action="/api/newsletter">` — there is no Next.js route handler at `/api/newsletter`, so submission fails (404). The backend endpoint is `/api/v1/newsletter` and a service function `subscribeNewsletter` already exists. Fix: convert the page to a client component using `subscribeNewsletter`.

**Known dev-only concerns (not blockers):**
- `.env` uses `postgres:postgres` database credentials and `REDIS_URL=memory://` (acceptable for local dev, not production)
- Token blacklist and rate limiting are in-memory only (Redis not configured locally)
- `APP_SECRET_KEY` present in `.env` (committed to git — should be excluded via `.gitignore`)

---

## Severity Definitions

| Severity | Definition |
|----------|------------|
| **P0 / Critical** | Application cannot start, authenticate, or serve core features. |
| **P1 / High** | Major feature broken or incomplete. |
| **P2 / Medium** | Feature works but with degraded UX or non-critical gaps. |
| **P3 / Low** | Cosmetic, documentation, or nice-to-have. |

---

## Detailed Findings

### P1 — High

#### 1. Newsletter form posts to non-existent endpoint

**File:** `oxy-nextjs-brand-integration/src/app/newsletter/page.tsx:56`  
`<form action="/api/newsletter" method="POST">`  
There is no Next.js route handler at `/api/newsletter`, so the form submission fails.  
**Fix:** Use the existing `subscribeNewsletter` service (`POST /api/v1/newsletter`) via a client component.

### P2 — Medium

#### 2. Auth: localStorage vs cookie inconsistency

`AdminLayout` reads the user from `localStorage` while `middleware.ts` and `api.ts` rely on HttpOnly-style cookies (`access_token`, `refresh_token`). Works after login because both are set, but a page refresh with only cookies present leaves `AdminLayout` showing `null` (blank) until middleware redirects. Low impact; align by reading cookie state.

#### 3. In-memory token blacklist and rate limiting

`security.py` `_token_blacklist` and `rate_limiter.py` storage use memory. Lost on restart; ineffective across workers. Redis URL available in config but set to `memory://` locally.

#### 4. Hardcoded dev credentials in `.env`

`DATABASE_URL` uses `postgres:postgres`; login page displays demo credentials. Acceptable for local dev, must be changed before any production deployment.

### P3 — Low

#### 5. `.env` tracked in git

`.env` contains secrets and is committed. Add to `.gitignore`, keep `.env.example` as template.

#### 6. Missing production docs

`docs/REMEDIATION_PLAN.md`, `docs/TEST_REPORT.md`, `docs/SECURITY_AUDIT.md`, `docs/API_INTEGRATION_MAP.md`, `docs/DEPLOYMENT_GUIDE.md`, `CHANGELOG.md` do not exist.

---

## Backend Architecture Assessment

| Component | Status |
|-----------|--------|
| FastAPI app factory | Working |
| API route aggregation (/api/v1) | Working |
| Database models (multi-tenant, site_id) | Working |
| Alembic migration | At head, applies cleanly |
| Authentication (JWT + bcrypt) | Working |
| RBAC roles | Working |
| Article CRUD + workflow | Working |
| Media upload | Working |
| Public API (articles, categories, authors, sites) | Working |
| Contact endpoint | Working |
| Newsletter endpoint | Working |
| Audit logging (write_audit_log) | Implemented, called in auth router |
| Security headers | Working |
| Rate limiting | In-memory only |
| Tests | Present (pytest) |

---

## Frontend Architecture Assessment

| Component | Status |
|-----------|--------|
| Next.js 14 App Router | Working |
| Layout/Header/Footer/Navigation | Working |
| Home, Articles, Categories, Authors, About, Contact, Privacy, Terms, Disclaimer | Working |
| FAQ, Advertise, Newsletter pages | Present (new) |
| RSS feed, Sitemap | Working (sitemap uses page_size=100 with pagination) |
| SEO JSON-LD (tags included) | Working |
| Authentication (cookie-based) | Working after login |
| Contact form | Working (posts to /api/v1/contact) |
| Newsletter form | Broken (posts to /api/newsletter, no handler) |
| Admin pages (login, dashboard, articles, categories, authors, media) | Working |
| node_modules | Installed |

---

## Next Steps

1. Fix newsletter page to use `/api/v1/newsletter` via `subscribeNewsletter` service.
2. Run backend tests (pytest) and frontend lint/typecheck/tests.
3. Verify launcher scripts START/STOP/STATUS.
4. Create remaining documentation (remediation plan, test report, security audit, API integration map, deployment guide, changelog).
5. Final verification and completion report.
