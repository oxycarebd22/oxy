# OXY Test Report

**Date:** 2026-12-20  
**Project:** OXY AdSense Publishing Network  
**Location:** D:\project\oxy  
**Branch:** main

---

## Backend Tests (pytest)

**Command:** `.venv/Scripts/python.exe -m pytest -q`  
**Working dir:** `services/api`

| Result | Count |
|--------|-------|
| Passed | 107 |
| Failed | 0 |
| Skipped | 1 |
| Total | 108 |

**Test files:** `tests/conftest.py`, `tests/test_articles.py`, `tests/test_auth.py`, `tests/test_categories_authors.py`, `tests/test_media_security.py`, `tests/test_public_api.py`

**Notes:**
- 1 skipped test is an expected conditional skip.
- 4 new security regression tests added: path traversal storage safety (2), SVG rejection (1, updated from allowed→rejected), token blacklist rejection (1), logout blacklisting (1).
- Warnings: asyncio loop scope default (pytest-asyncio config), pydantic placeholder secret warning (test .env), alembic path_separator deprecation, SAWarning transaction deassociation — none are failures.

---

## Frontend Tests

### TypeScript (`tsc --noEmit`)

**Command:** `node ./node_modules/typescript/bin/tsc --noEmit`  
**Result:** PASS (no errors)

### ESLint (`next lint`)

**Command:** `./node_modules/.bin/next.cmd lint`  
**Result:** PASS (0 errors; informational warnings only — unused `useEffect` deps, `img` vs `<Image />`, alt text)  
**Note:** Added `.eslintrc.json` (extends `next/core-web-vitals`) so the lint script runs non-interactively.

### Jest

**Command:** `node ./node_modules/jest/bin/jest.js`  
**Result:** PASS

| Result | Count |
|--------|-------|
| Passed | 2 |
| Failed | 0 |
| Total | 2 |

**Test file:** `src/lib/utils.test.ts`

---

## Integration Verification (manual, live services)

Started backend (`uvicorn app.main:app --port 8000`) and frontend (`next dev --port 3000`) and verified live:

| Check | URL / Action | Result |
|-------|--------------|--------|
| Backend health | `GET /health` | 200 `{"healthy":true}` |
| Backend API health | `GET /api/v1/health` | 200 database ok |
| Site | `GET /api/v1/sites/current` | 200 |
| Categories | `GET /api/v1/categories` | 200 |
| Authors | `GET /api/v1/authors` | 200 |
| Articles (paginated) | `GET /api/v1/articles?page=1&page_size=10` | 200 |
| Frontend homepage | `GET http://127.0.0.1:3000` | 200 (62 KB) |
| Newsletter subscribe | `POST /api/v1/newsletter` | 201 |
| Contact submit | `POST /api/v1/contact` | 201 |
| Admin login | `POST /api/v1/auth/login` (admin / ChangeMeLocalDev123!) | 200 tokens returned |
| Protected profile | `GET /api/v1/auth/me` with Bearer token | 200 admin user |
| Article page with tags | `GET http://127.0.0.1:3000/articles/practical-introduction-to-rag` | 200 (67 KB); Article JSON-LD renders `keywords`/`articleSection` — previously crashed with `TypeError: Cannot read properties of undefined (reading 'length')` |
| Alembic | `alembic current` / `heads` | `65b50e2d1639` (head) |
| Python imports | `import sqlalchemy, alembic, psycopg, pydantic_settings` | IMPORTS OK |
| Launcher STATUS | `scripts/status.ps1 -Verbose` | DB running; backend/frontend correctly reported not running |

---

## Launcher Scripts

| Script | Status |
|--------|--------|
| `START.bat` | Delegates to `scripts/start.ps1` (validates deps, DB, migrations, starts backend+frontend, waits for health) |
| `STOP.bat` | Delegates to `scripts/stop.ps1 -Force` (stops only launcher-tracked backend/frontend PIDs) |
| `STATUS.bat` | Delegates to `scripts/status.ps1` (process + health + database + PID tracking) |

STATUS verified live: correctly identifies running/stopped processes and DB health.

---

## Summary

| Suite | Result |
|-------|--------|
| Backend pytest | 103 passed, 1 skipped |
| Frontend TypeScript | Pass |
| Frontend ESLint | Pass (warnings only) |
| Frontend Jest | 2 passed |
| Live integration | All checks passed |
| Launcher STATUS | Pass |

**Overall:** All available tests pass. No critical runtime errors remain.
