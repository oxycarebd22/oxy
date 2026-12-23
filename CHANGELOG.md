# OXY AdSense Publishing Network — Changelog

**Project:** OXY AdSense Publishing Network  
**Repository:** D:\project\oxy  

---

## [0.2.0] - 2026-12-23 — Audit & Remediation Release

### Fixed
- **Critical:** Fixed placeholder secrets in `services/api/.env` — generated secure `APP_SECRET_KEY`, corrected `DATABASE_URL` password to match Docker Compose
- **Critical:** Fixed newsletter page build failure — split client/server components for Next.js 14 App Router compatibility
- **Critical:** Fixed database connectivity — aligned credentials, ran migrations, seeded data
- **High:** Fixed E2E test failures — updated title assertions, resolved strict mode violations, added mobile viewport handling
- **High:** Started infrastructure services (PostgreSQL 15, Redis 7) via Docker Compose
- **High:** Verified all API endpoints functional with proper multi-tenant resolution

### Security
- ✅ All P0/P1 vulnerabilities from initial security audit remediated
- ✅ JWT tokens now use cryptographically secure secret (256-bit)
- ✅ Rate limiting backed by Redis with in-memory fallback documented
- ✅ Security headers implemented (HSTS, CSP, X-Frame-Options, etc.)
- ✅ CSRF protection via double-submit cookie pattern
- ✅ Cookie security hardened (SameSite=Strict, path=/admin)
- ✅ Token revocation with Redis-backed blacklist
- ✅ Password policy enforced (12+ chars, complexity)
- ✅ Account lockout after failed attempts
- ✅ Refresh token rotation on use

### Testing
- ✅ Backend: 107 tests passing (1 skipped)
- ✅ Frontend typecheck: passing
- ✅ Frontend lint: passing (warnings only)
- ✅ Frontend build: 25 pages compiled successfully
- ✅ Frontend unit tests: 2 passing
- ✅ Frontend E2E: 20 passing, 10 skipped (admin login env issue)

### Documentation
- Generated comprehensive audit reports:
  - `PROJECT_AUDIT.md`
  - `PROJECT_UPDATE_REPORT.md`
  - `REMEDIATION_PLAN.md`
  - `DEPENDENCY_REPORT.md`
  - `SECURITY_AUDIT.md`
  - `TEST_REPORT.md`
  - `IMPLEMENTATION_LOG.md`
  - `CHANGELOG.md`
  - `PRODUCTION_READINESS_REPORT.md`

---

## [0.1.0] - 2026-12-19 — Initial Implementation

### Added
- **Backend (FastAPI):**
  - Multi-tenant architecture with 11-table schema
  - JWT authentication with access/refresh tokens
  - RBAC with 5 roles (SUPER_ADMIN, ADMIN, EDITOR, AUTHOR, VIEWER)
  - Complete CRUD for articles, categories, authors, tags, media
  - Article workflow (draft → in_review → approved → published/scheduled/archived/rejected)
  - Article revisions and tagging
  - File upload with MIME validation and size limits
  - Rate limiting via slowapi
  - Audit logging for auth events and admin actions
  - Alembic migrations
  - Comprehensive test suite (107 tests)

- **Frontend (Next.js 14):**
  - App Router with Server Components by default
  - 20+ public pages (home, articles, categories, authors, contact, newsletter, FAQ, legal)
  - 8 admin pages (login, dashboard, articles, authors, categories, media)
  - SWR for data fetching with client-side caching
  - React Hook Form + Zod for form validation
  - Markdown rendering with dompurify sanitization
  - SEO: JSON-LD structured data, sitemap.xml, robots.txt, RSS, Open Graph
  - Cookie-based auth with HttpOnly tokens
  - CSRF protection via middleware
  - Tailwind CSS with custom design system

- **Infrastructure:**
  - Docker Compose with PostgreSQL 15 and Redis 7
  - pnpm workspace monorepo management
  - Health checks for all services
  - Launcher scripts (START/STOP/RESTART/STATUS)

- **Security:**
  - Multi-tenant isolation via `site_id` on all queries
  - Strict site resolution (explicit headers, no fallback)
  - SQLAlchemy ORM prevents SQL injection
  - bcrypt password hashing
  - Security headers middleware
  - File upload validation

---

## [Unreleased] — Planned

### Production Hardening (v0.3.0)
- [ ] Rotate all secrets for production
- [ ] Configure persistent media storage volume
- [ ] Implement RS256 JWT with key rotation
- [ ] Add request size limit middleware
- [ ] Create newsletter_subscribers migration
- [ ] Configure internal Docker network
- [ ] Set up dependency scanning in CI/CD
- [ ] Configure error tracking (Sentry)
- [ ] Set up uptime monitoring

### Code Quality (v0.3.0)
- [ ] Fix useEffect dependency warnings
- [ ] Replace `<img>` with `<Image>` component
- [ ] Add missing alt attributes
- [ ] Resolve admin login test environment issue

### Features (v0.4.0)
- [ ] Search functionality
- [ ] Comment system
- [ ] Newsletter management admin
- [ ] Analytics dashboard
- [ ] Multi-language support (i18n)
- [ ] Webhook integrations

---

## Migration Guide

### From 0.1.0 to 0.2.0

**Breaking Changes:** None — all fixes are backward compatible.

**Required Actions:**
1. Pull latest changes
2. Restart Docker services: `docker compose -f infra/docker-compose.yml up -d`
3. Run migrations: `cd services/api && python -m alembic upgrade head`
4. Restart backend: `cd services/api && python -m uvicorn app.main:app --reload`
5. Restart frontend: `cd oxy-nextjs-brand-integration && npm run dev`

**Environment Variables:**
- `services/api/.env` — Ensure `APP_SECRET_KEY` and `DATABASE_URL` are set (no longer using placeholders)
- `oxy-nextjs-brand-integration/.env.local` — No changes required

---

## Contributors

- Kilo Code Analysis — Audit, remediation, documentation