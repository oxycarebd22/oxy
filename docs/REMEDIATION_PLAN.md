# OXY Remediation Plan

**Project:** OXY AdSense Publishing Network  
**Location:** D:\project\oxy  
**Branch:** main  
**Status:** In progress

---

## Summary of Current State

The application is substantially operational after the recovery work:

- **Backend:** FastAPI starts, `GET /health` → healthy, `GET /api/v1/health` → database ok. Alembic at head `65b50e2d1639`. PostgreSQL container `adsense-db` healthy. Database seeded (site `ai-tech`, admin user). All public and auth API endpoints verified returning 200. Backend tests: **103 passed, 1 skipped**.
- **Frontend:** Next.js 14. `tsc --noEmit` passes. Jest tests: **2 passed**. ESLint runs non-interactively (errors fixed; warnings only). All public pages and admin pages present. Newsletter page fixed to call `/api/v1/newsletter`.
- **Launcher:** START.bat / STOP.bat / STATUS.bat plus PowerShell scripts in `scripts/` present.

## Remediation Items

### Completed

| # | Item | Result |
|---|------|--------|
| 1 | Python venv import check (`sqlalchemy, alembic, psycopg, pydantic_settings`) | IMPORTS OK |
| 2 | PostgreSQL container health (`adsense-db` on 5432) | Healthy |
| 3 | Alembic `current`/`heads` at `65b50e2d1639` | At head |
| 4 | Backend startup + `GET /health` | Healthy |
| 5 | Public API endpoints (sites, categories, authors, articles) | All 200 |
| 6 | Backend test suite (pytest) | 103 passed, 1 skipped |
| 7 | Frontend `tsc --noEmit` | Pass |
| 8 | Frontend Jest tests | 2 passed |
| 9 | Frontend ESLint (`next lint`) | Pass (warnings only) |
| 10 | Newsletter page: posts to `/api/v1/newsletter` via `subscribeNewsletter` | Fixed |
| 11 | ESLint `react/no-unescaped-entities` errors (about, admin, contact, faq, not-found) | Fixed |
| 12 | Added `.eslintrc.json` so `next lint` runs non-interactively | Added |

### Remaining / Recommended

| # | Item | Priority | Notes |
|---|------|----------|-------|
| 13 | Replace default DB credentials (`postgres:postgres`) with strong credentials | High | Dev-only currently; required before production |
| 14 | Configure Redis for rate limiting and token revocation (currently `memory://`) | Medium | Dev acceptable; production needs Redis |
| 15 | Add `.env` to `.gitignore` (currently tracked with secrets) | Medium | Security |
| 16 | Align AdminLayout auth state (localStorage) with cookie-based middleware/api | Low | Works after login; minor inconsistency on refresh |
| 17 | Run full integration flow via START.bat/STOP.bat/STATUS.bat | High | Verify launcher end-to-end |
| 18 | Create remaining docs: TEST_REPORT.md, SECURITY_AUDIT.md, API_INTEGRATION_MAP.md, DEPLOYMENT_GUIDE.md, CHANGELOG.md | Medium | Documentation deliverables |

## Verification Commands

Backend:
```
cd services/api
.venv/Scripts/python.exe -c "import sqlalchemy, alembic, psycopg, pydantic_settings; print('IMPORTS OK')"
.venv/Scripts/python.exe -m alembic current
.venv/Scripts/python.exe -m alembic heads
.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
# in another shell:
.venv/Scripts/python.exe -m pytest -q
```

Frontend:
```
cd oxy-nextjs-brand-integration
node ./node_modules/typescript/bin/tsc --noEmit
node ./node_modules/jest/bin/jest.js
./node_modules/.bin/next.cmd lint
npm run dev
```

Launcher:
```
START.bat
STATUS.bat --verbose
STOP.bat
```

## Safety Constraints

- Never delete the database or run `docker compose down -v`.
- Never `git reset --hard` or discard uncommitted changes.
- Never commit `.env` files or expose secrets.
- Only run migrations after reviewing their effects; never downgrade base against production data.
