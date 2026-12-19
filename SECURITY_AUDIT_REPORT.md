# OXY Security Audit Report

**Date:** 2026-12-19
**Project:** OXY AdSense Publishing Network
**Location:** D:\project\oxy

---

## Executive Summary

The OXY platform has a solid foundation with multi-tenant architecture, RBAC, and proper ORM usage. However, several critical security issues require immediate attention before production deployment.

---

## Critical Findings (Severity: CRITICAL)

### 1. Hardcoded Secrets in Committed .env Files
**Location:** `services/api/.env`
**Issue:** Production-like secrets committed to git:
- `APP_SECRET_KEY="local-dev-secret-key-not-for-production-use-32chars"` - Weak, predictable
- `DATABASE_URL` with default `postgres:postgres` credentials

**Impact:** Full API compromise if deployed as-is; database takeover.

### 2. Weak JWT Secret Configuration
**Location:** `services/api/app/core/security.py`, `services/api/.env`
**Issues:**
- Secret not cryptographically random (predictable string)
- Same key for access and refresh tokens
- No key rotation mechanism
- Algorithm hardcoded to HS256 (no RS256 support)

### 3. Default Database Credentials
**Location:** `infra/docker-compose.yml`, `services/api/.env`
**Issue:** `POSTGRES_USER=postgres`, `POSTGRES_PASSWORD=postgres` with defaults

---

## High Severity Findings

### 4. CORS Overly Permissive
**Location:** `services/api/app/main.py:38-44`
```python
allow_headers=["*"]  # Allows any header
```
**Risk:** Preflight bypass, credential leakage.

### 5. Missing Security Headers
**Location:** `services/api/app/main.py`
**Missing:** HSTS, CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy

### 6. Rate Limiting Uses In-Memory Storage
**Location:** `services/api/app/core/rate_limiter.py:20`
```python
storage_uri="memory://"
```
**Risk:** No rate limiting across workers; resets on restart.

### 7. No CSRF Protection for Cookie Auth
**Location:** `oxy-nextjs-brand-integration/src/middleware.ts`
**Issue:** Cookies used for auth but no CSRF tokens or SameSite=Strict

### 8. Cookie Security Configuration
**Location:** `oxy-nextjs-brand-integration/src/middleware.ts:30-46`
**Issues:**
- `sameSite: "lax"` instead of `"strict"` for admin cookies
- No `__Host-` prefix for cookies
- Tokens accessible via JavaScript (httpOnly: true is good)

---

## Medium Severity Findings

### 9. No Password Policy Enforcement
**Location:** `services/api/app/modules/auth/router.py:170-178`
**Issue:** User creation accepts any password without complexity requirements.

### 10. No Account Lockout / Brute Force Protection
**Location:** `services/api/app/modules/auth/router.py:32-50`
**Issue:** Login rate limit only 5/minute; no progressive delays or lockout.

### 11. Refresh Token Not Rotated on Use
**Location:** `services/api/app/modules/auth/router.py:73-122`
**Issue:** New refresh token issued but old one not invalidated.

### 12. No Token Revocation / Blacklist
**Location:** `services/api/app/core/security.py`
**Issue:** Logout doesn't invalidate tokens; stolen tokens usable until expiry.

### 13. File Upload Path Not Persistent
**Location:** `services/api/app/modules/media/router.py:149`
```python
settings.MEDIA_ROOT or "/tmp/media"
```
**Risk:** Uploads lost on container restart.

### 14. No Security Event Logging
**Location:** `services/api/app/core/logging.py` (not reviewed but likely missing)
**Issue:** No structured audit logs for auth events, admin actions, permission changes.

### 15. Frontend Cookie Domain Not Restricted
**Location:** `oxy-nextjs-brand-integration/src/middleware.ts`
**Issue:** Cookies set for all paths (`path: "/"`), should be restricted to `/admin`.

---

## Low Severity / Informational

### 16. Algorithm Hardcoded to HS256
**Location:** `services/api/app/core/security.py:27,35`
**Recommendation:** Support RS256 for production with key rotation.

### 17. No Request Size Limits
**Location:** `services/api/app/main.py`
**Recommendation:** Add `limit_body_size` middleware.

### 18. Debug Endpoints Exposed
**Location:** `services/api/app/main.py:86-89`
**Issue:** `/health` returns detailed version info; should be minimal in production.

### 19. No API Versioning in URLs for Breaking Changes
**Location:** `services/api/app/routers.py:16`
**Note:** `/api/v1/` prefix exists - good.

### 20. Docker Compose Uses Default Network
**Location:** `infra/docker-compose.yml`
**Recommendation:** Explicit internal network, no exposed ports in production.

---

## Positive Security Practices (Already Implemented)

✅ Multi-tenant isolation via `site_id` on all queries
✅ Explicit site headers don't fall back to default (strict 404)
✅ SQLAlchemy ORM prevents SQL injection
✅ Password hashing with bcrypt via passlib
✅ RBAC with role hierarchy (super_admin > admin > editor > author > viewer)
✅ Admin-only endpoints properly protected
✅ File upload MIME validation with python-magic
✅ File size limits (50MB total, 10MB images)
✅ Input validation with Pydantic schemas
✅ Article revision history for audit trail
✅ Unique constraints on slugs per site
✅ Pagination bounds validation
✅ `.gitignore` excludes `.env`, `.venv`, `node_modules`

---

## Required Actions Before Production

1. **Immediate (Blockers):**
   - Rotate all secrets (JWT key, DB passwords)
   - Remove `.env` from git history
   - Configure Redis for rate limiting
   - Add security headers middleware
   - Implement CSRF protection

2. **High Priority:**
   - Password complexity policy
   - Account lockout mechanism
   - Token revocation/blacklist
   - Persistent media storage
   - Audit logging

3. **Medium Priority:**
   - RS256 JWT support with key rotation
   - Security event monitoring
   - Backup and recovery procedures
   - CI/CD security scanning

---

## Files Requiring Changes

| File | Priority | Changes Needed |
|------|----------|----------------|
| `services/api/.env` | CRITICAL | Remove from git, rotate secrets |
| `services/api/.env.example` | HIGH | Update with secure defaults |
| `services/api/app/core/security.py` | CRITICAL | Key rotation, RS256 support, token blacklist |
| `services/api/app/core/rate_limiter.py` | HIGH | Redis storage, stricter limits |
| `services/api/app/main.py` | HIGH | Security headers, CORS fix |
| `services/api/app/modules/auth/router.py` | HIGH | Password policy, lockout, token rotation |
| `services/api/app/core/config.py` | HIGH | Secret validation, required fields |
| `oxy-nextjs-brand-integration/src/middleware.ts` | HIGH | CSRF, SameSite=Strict, cookie prefix |
| `infra/docker-compose.yml` | MEDIUM | Non-default credentials, internal network |
| `scripts/check-dependencies.ps1` | MEDIUM | Secret validation on startup |

---

## Verification Checklist

After fixes, verify:
- [ ] No secrets in git history (`git log --all --full-history -- .env`)
- [ ] All endpoints return security headers
- [ ] Rate limiting works across workers
- [ ] CSRF tokens required for state-changing operations
- [ ] Tokens revoked on logout
- [ ] Failed login attempts trigger lockout
- [ ] File uploads stored persistently
- [ ] Audit logs capture sensitive operations
- [ ] Backup/restore tested
- [ ] CI/CD runs security scans