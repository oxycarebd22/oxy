# OXY Deployment Guide

**Project:** OXY AdSense Publishing Network  
**Location:** D:\project\oxy

---

## Prerequisites

| Software | Minimum | Install |
|----------|---------|---------|
| Windows | 11 (Build 22000+) | — |
| PowerShell | 5.1+ | Built-in |
| Python | 3.10+ (3.12 recommended) | python.org (not Microsoft Store) |
| Node.js | 18+ LTS | OpenJS.NodeJS.LTS |
| Docker Desktop | Latest | Docker.DockerDesktop |
| PostgreSQL | 15 | via Docker (`infra/docker-compose.yml`) |

## Local Development (Launcher)

### 1. Clone / open the project
Open `D:\project\oxy`. Branch: `main`.

### 2. Backend environment
```powershell
python -m venv services/api\.venv
services/api\.venv\Scripts\pip install -r services/api\requirements.txt
```

### 3. Environment files
- Copy `services/api/.env.example` → `services/api/.env` and set `DATABASE_URL`, `APP_SECRET_KEY`.
- Copy `oxy-nextjs-brand-integration/.env.example` → `.env.local` (API URL, site key).
- **Never commit `.env` or `.env.local`.**

### 4. Start
```powershell
START.bat
```
What it does: validates dependencies → checks PostgreSQL (Docker) → runs Alembic migrations → starts FastAPI (port 8000) → starts Next.js (port 3000) → verifies health → opens browser.

### 5. Stop / Status
```powershell
STOP.bat        # stops only launcher-tracked backend/frontend
STATUS.bat      # service health
STATUS.bat --verbose
```

## Backend (manual)

```powershell
cd services/api
.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
Health: `GET http://127.0.0.1:8000/health`

### Migrations
```powershell
.venv\Scripts\python.exe -m alembic current
.venv\Scripts\python.exe -m alembic heads
.venv\Scripts\python.exe -m alembic upgrade head
```
Only run migrations after reviewing effects. Never `downgrade base` against data you want to keep.

### Seed (dev)
```powershell
.venv\Scripts\python.exe -m app.seed
```
Creates site `ai-tech`, admin user `admin / ChangeMeLocalDev123!`, categories, author, sample articles.

### Tests
```powershell
.venv\Scripts\python.exe -m pytest -q
```

## Frontend (manual)

```powershell
cd oxy-nextjs-brand-integration
npm run dev        # or pnpm dev
```
Homepage: `http://127.0.0.1:3000`

### Checks
```powershell
node ./node_modules/typescript/bin/tsc --noEmit
./node_modules/.bin/next.cmd lint
node ./node_modules/jest/bin/jest.js
```

## Docker

Database via compose:
```powershell
docker compose -f infra/docker-compose.yml up -d
```
Do **not** run `docker compose down -v` (destroys data).

## Production Checklist

- [ ] Replace `postgres:postgres` with strong database credentials
- [ ] Generate strong `APP_SECRET_KEY` (`secrets.token_urlsafe(32)+`)
- [ ] Add `.env` / `.env.local` to `.gitignore`; never commit
- [ ] Set `APP_ENV=production`
- [ ] Configure Redis (`REDIS_URL=redis://...`) for rate limiting + token revocation
- [ ] Restrict `CORS_ORIGINS` to production domains
- [ ] Run `alembic upgrade head` against production database
- [ ] Remove demo credentials from login page
- [ ] Enable `SECURE_HEADERS_ENABLED=true`
- [ ] Run behind HTTPS; cookies set `Secure`

## Ports

| Service | Port |
|---------|------|
| Backend (FastAPI) | 8000 |
| Frontend (Next.js) | 3000 |
| PostgreSQL | 5432 |
| API docs (Swagger) | 8000/docs |

## Safety Rules

- Never delete the database or run `docker compose down -v`.
- Never `git reset --hard` or discard uncommitted changes.
- Never commit `.env` files or expose secrets/API keys.
- Never modify production data without explicit authorization.
