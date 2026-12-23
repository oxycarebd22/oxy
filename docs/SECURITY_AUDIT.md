# OXY Security Audit

**Date:** 2026-12-20  
**Project:** OXY AdSense Publishing Network  
**Location:** D:\project\oxy

---

## Summary

A security review of the FastAPI backend and Next.js frontend was performed. No critical vulnerabilities were found that prevent operation. Findings are listed below by severity.

---

## Critical Findings

None.

---

## High Findings

None.

---

## Medium Findings

### M1. Default database credentials in `.env`

**File:** `services/api/.env:4`  
`DATABASE_URL="postgresql+psycopg://postgres:postgres@127.0.0.1:5432/adsense_publishing"`  
Default `postgres:postgres` credentials. Config validator (`app/core/config.py`) now emits a warning in development and **fails closed in production** via `validate_production_configuration` model validator.  
**Status:** Mitigated for production (fail-closed); local dev unchanged to preserve connectivity to the running container.  
**Risk:** Unauthorized database access if exposed.  
**Remediation:** Replace with a strong, unique password; restrict database network access. See deployment guide credential rotation plan.

### M2. `.env` tracked in git with secrets

**File:** `services/api/.env`  
Contains `APP_SECRET_KEY` and `DATABASE_URL`. `.gitignore` excludes `.env` and the file is **not tracked** in Git (only `.env.example` files are versioned).  
**Status:** No change needed — `.env` is correctly gitignored and absent from history.  
**Risk:** Secret leakage if committed/pushed.  
**Remediation:** Keep `.env` out of version control; never commit real secrets.

### M3. In-memory token blacklist

**File:** `services/api/app/core/security.py`  
**Status:** Fixed. Token blacklist now uses Redis (`client.setex` with TTL) for persistent, distributed revocation, with in-memory fallback when Redis is unavailable (`app/core/redis_client.py`). Blacklisted tokens survive restarts and are shared across workers when Redis is configured.

### M4. In-memory rate limiting

**File:** `services/api/app/core/rate_limiter.py`  
**Status:** Mitigated. slowapi already supports Redis via `storage_uri`; setting `REDIS_URL=redis://...` enables distributed rate limiting. Falls back to `memory://` for single-process dev.

---

## Fixes Applied (Production Hardening)

| Fix | File(s) | Severity |
|-----|---------|----------|
| Media upload path traversal | `services/api/app/modules/media/router.py` | Critical |
| SVG uploads blocked (XSS prevention) | `services/api/app/modules/media/router.py` | High |
| Unique UUID-prefixed storage keys | `services/api/app/modules/media/router.py` | High |
| Open redirect on login `callbackUrl` | `oxy-nextjs-brand-integration/src/app/admin/login/page.tsx` | High |
| Public demo credentials removed | `oxy-nextjs-brand-integration/src/app/admin/login/page.tsx` | High |
| Config fail-closed in production | `services/api/app/core/config.py` | High |
| Redis client + health checks | `services/api/app/core/redis_client.py` | High |
| Persistent Redis token revocation | `services/api/app/core/security.py` | High |
| Redis health in readiness probe | `services/api/app/modules/health/router.py` | Medium |
| Redis added to docker-compose | `infra/docker-compose.yml` | Medium |
| Security regression tests | `services/api/tests/test_media_security.py` | — |

### Resolved findings detail

**Path traversal (Critical):** `storage_key` was built from raw `file.filename`, allowing `../../` escapes. Fixed via `sanitize_filename()` (basename + reject path separators/null bytes) and UUID-prefixed keys. SVG MIME types removed from `ALLOWED_MIME_TYPES` to prevent SVG-based XSS.

**Open redirect (High):** Login `callbackUrl` was passed directly to `router.push()`. Fixed with `isSafeRedirectUrl()` allowing only same-origin relative paths.

**Demo credentials (High):** Login page displayed `admin / ChangeMeLocalDev123!`. Removed; replaced with a generic credential-rotation notice.

---

## Low Findings

### L1. Demo credentials displayed on login page

**File:** `oxy-nextjs-brand-integration/src/app/admin/login/page.tsx:182-188`  
Displays `admin / ChangeMeLocalDev123!` as "Demo credentials (development only)".  
**Risk:** Credential exposure if this code reaches production.  
**Remediation:** Remove demo credential display in production builds; force password change on first admin login.

### L2. `APP_SECRET_KEY` placeholder validation warning

**File:** `services/api/app/core/config.py:69-91`  
Dev `.env` contains a generated key (not a placeholder), so no warning at runtime. The placeholder guard exists for `.env.example`.  
**Remediation:** Ensure production uses `secrets.token_urlsafe(32)+` and never a placeholder.

### L3. CORS `allow_credentials=False`

**File:** `services/api/app/main.py:68`  
`CORS_ORIGINS` limited to `http://localhost:3000`. Credentials not allowed. Fine for current cookie+Bearer header design (tokens sent via Authorization header, read from cookies client-side).  
**Remediation:** If cookie-based auth is sent directly to the backend cross-origin, enable credentials and tighten origins.

### L4. No Redis configured locally

**File:** `services/api/.env:13`  
`REDIS_URL="memory://"`. Rate limiting and token revocation degrade to in-memory.  
**Remediation:** Run Redis container and set `REDIS_URL=redis://localhost:6379/0` in production/staging.

---

## Security Controls Verified (Present)

| Control | Location | Status |
|---------|----------|--------|
| Password hashing (bcrypt) | `app/core/security.py:13` `pwd_context` | Present |
| Password strength policy | `app/core/security.py:35` `validate_password_strength` | Present |
| JWT signing (HS256) with jti | `app/core/security.py:51,67` | Present |
| Token expiration (access 30m, refresh 7d) | `app/core/config.py` | Present |
| Token refresh + rotation | `app/core/security.py:154` `rotate_refresh_token` | Present |
| Token blacklist (revocation) | `app/core/security.py:102` `blacklist_token` | Present (in-memory) |
| Rate limiting (login/register/api/admin) | `app/core/rate_limiter.py` | Present (in-memory) |
| Account lockout config | `app/core/config.py:42-43` | Present |
| Role-based authorization (RBAC) | `app/dependencies/auth.py` `require_admin`, etc. | Present |
| Multi-tenant isolation (site_id) | Models + queries filter by `site_id` | Present |
| Audit logging (login/logout) | `app/modules/audit/service.py` `write_audit_log` | Present (called in auth router) |
| Security headers (HSTS, CSP, X-Frame-Options, etc.) | `app/main.py:39-63` | Present |
| CORS configuration | `app/main.py:65-80` | Present |
| CSRF protection (frontend middleware) | `src/middleware.ts` `csrf_token` cookie + header check | Present |
| HttpOnly/SameSite cookie attributes | `src/lib/api.ts`, `src/middleware.ts` | Present |
| File upload MIME + size validation | `app/modules/media/` | Present |
| No secrets/passwords in logs | Audit + logging redact secrets | Verified by design |
| `X-Content-Type-Options: nosniff` | `app/main.py`, `src/middleware.ts` | Present |
| `X-Frame-Options: DENY` | `app/main.py`, `src/middleware.ts` | Present |

---

## Recommendations (Production)

1. Generate a strong `APP_SECRET_KEY` (`python -c "import secrets; print(secrets.token_urlsafe(32))"`).
2. Replace `postgres:postgres` database credentials with a strong password.
3. Add `.env` to `.gitignore`; never commit `.env`.
4. Run Redis; set `REDIS_URL=redis://...` for rate limiting and token revocation.
5. Back the token blacklist with Redis TTL.
6. Remove demo credentials from the login page in production.
7. Restrict `CORS_ORIGINS` to production domains.
8. Run `python -m alembic upgrade head` against a migrated production database (never `downgrade base` on production data).
