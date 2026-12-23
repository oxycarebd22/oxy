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
| Redis | 7 | via Docker (`infra/docker-compose.yml`) |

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

Start all infrastructure (PostgreSQL + Redis):
```powershell
docker compose -f infra/docker-compose.yml up -d
```
Do **not** run `docker compose down -v` (destroys data).

Redis is started automatically with the compose file. The backend connects via `REDIS_URL` (defaults to `memory://` for local dev; set to `redis://localhost:6379/0` in production). The health endpoint `GET /api/v1/health` reports `redis: ok` or `redis: unavailable`.

### Database backup and restore

Never run destructive operations against production data without explicit authorization.

**Backup (PostgreSQL):**
```powershell
# Dump the production database
docker exec adsense-db pg_dump -U postgres -d adsense_publishing > backups\adsense_publishing_$(Get-Date -Format "yyyyMMdd_HHmmss").sql
```

**Restore (PostgreSQL):**
```powershell
# Restore into the running container (review the dump first!)
type backups\adsense_publishing_YYYYMMDD_HHMMSS.sql | docker exec -i adsense-db psql -U postgres -d adsense_publishing
```

**Media files backup:**
```powershell
# Media is stored under services/api/media (or MEDIA_ROOT)
Copy-Item -Recurse services/api\media backups\media_$(Get-Date -Format "yyyyMMdd_HHmmss")
```

**Restore verification:** After a restore, run `python -m alembic current` to confirm the schema is at head, then `GET /api/v1/health` to confirm database connectivity.

### Production Docker

`infra/docker-compose.yml` defines both `db` (PostgreSQL 15) and `redis` (Redis 7) services. Override credentials via environment variables:
- `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`
- `REDIS_PORT` (default 6379)

Bind the `db_data` volume to persistent storage in production. Do not mount host media directories into the container unless `MEDIA_ROOT` is configured accordingly.

## Health checks

- `GET /health` — lightweight liveness probe (`{"healthy": true}`)
- `GET /api/v1/health` — readiness probe including PostgreSQL and Redis status

## Production deployment (HTTPS and monitoring)

- Run the backend behind a reverse proxy (nginx, Traefik, or cloud load balancer) terminating HTTPS.
- Set `SECURE_HEADERS_ENABLED=true` and ensure cookies are marked `Secure` (`NODE_ENV=production` on frontend; `Secure` attribute set by middleware).
- Set `APP_ENV=production` so `config.py` fails closed on weak/default credentials.
- Restrict `CORS_ORIGINS` to production domains only.
- Configure `REDIS_URL=redis://<redis-host>:6379/0` for distributed rate limiting and persistent token revocation.
- Monitor: backend `/api/v1/health` endpoint, Redis `PING`, PostgreSQL `pg_isready`, and container restart counts.
- Structured logging is emitted via `app.core.logging`; forward `logs/` to your log aggregation system.

## Credential rotation plan

1. Generate a new `APP_SECRET_KEY`: `python -c "import secrets; print(secrets.token_urlsafe(32))"`
2. Rotate the database password: `ALTER USER postgres PASSWORD '...';` (then update `DATABASE_URL` and `POSTGRES_PASSWORD`)
3. Redeploy with the new values; existing JWTs signed with the old key become invalid immediately.
4. Blacklist any compromised tokens via the `/api/v1/auth/logout` endpoint or Redis directly.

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
| Redis | 6379 |
| API docs (Swagger) | 8000/docs |

## Safety Rules

- Never delete the database or run `docker compose down -v`.
- Never `git reset --hard` or discard uncommitted changes.
- Never commit `.env` files or expose secrets/API keys.
- Never modify production data without explicit authorization.
