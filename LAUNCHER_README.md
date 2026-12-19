# OXY One-Click Development Launcher

## Overview

This launcher provides a complete one-click development environment startup for the OXY AdSense Publishing Network. It coordinates all services required for local development:

- **PostgreSQL Database** (via Docker)
- **FastAPI Backend** (Python 3.10+, port 8000)
- **Next.js Frontend** (Node.js 18+, port 3000)

## Quick Start

### Double-click `START.bat`

This will automatically:
1. ✅ Validate Windows version, PowerShell, Python, Node.js, npm, Docker
2. ✅ Check Python virtual environment and dependencies
3. ✅ Check frontend Node.js dependencies
4. ✅ Start PostgreSQL Docker container (if not running)
5. ✅ Verify database connectivity
6. ✅ Run Alembic database migrations
7. ✅ Start FastAPI backend with hot-reload
8. ✅ Start Next.js frontend with hot-reload
9. ✅ Verify all service health checks
10. 🌐 Open browser to http://localhost:3000

### Other Commands

| Command | Description |
|---------|-------------|
| `STOP.bat` | Stop launcher-managed processes (backend, frontend) |
| `RESTART.bat` | Clean restart of all services |
| `STATUS.bat` | Show current status of all services |
| `STATUS.bat --verbose` | Detailed status with versions |
| `STATUS.bat --watch` | Live updating status (press Ctrl+C to exit) |

## Prerequisites

### Required Software

| Software | Minimum Version | Install Command |
|----------|-----------------|-----------------|
| Windows | 11 (Build 22000+) | - |
| PowerShell | 5.1+ | Built-in |
| Python | 3.10+ | `winget install Python.Python.3.12` |
| Node.js | 18+ LTS | `winget install OpenJS.NodeJS.LTS` |
| Docker Desktop | Latest | `winget install Docker.DockerDesktop` |

### Python Virtual Environment

The backend requires a Python virtual environment at `services/api/.venv`. If missing:

```powershell
# Option 1: Let the launcher create it (will prompt)
# Option 2: Manual creation
python -m venv services/api/.venv
services/api/.venv/Scripts/pip install -r services/api/requirements.txt
```

**⚠️ Known Issue: Application Control Policy**

On some Windows configurations, the Application Control policy may block DLLs in the virtual environment (especially SQLAlchemy C extensions). If you see errors like:
```
ImportError: DLL load failed while importing _immutabledict_cy: An Application Control policy has blocked this file.
```

**Solutions:**
1. Run PowerShell as Administrator and recreate the venv:
   ```powershell
   Remove-Item -Recurse -Force services/api/.venv
   python -m venv services/api/.venv
   services/api/.venv/Scripts/pip install -r services/api/requirements.txt
   ```

2. Or install Python from python.org (not Microsoft Store) which has better compatibility

3. Or configure Application Control policy to allow the venv path

## Configuration

### launcher.config.json

All launcher settings are in `launcher.config.json` at the project root:

```json
{
  "backend": {
    "directory": "services/api",
    "venvDirectory": "services/api/.venv",
    "host": "127.0.0.1",
    "port": 8000,
    "healthEndpoint": "/health"
  },
  "frontend": {
    "directory": "oxy-nextjs-brand-integration",
    "host": "127.0.0.1",
    "port": 3000,
    "healthEndpoint": "/"
  },
  "database": {
    "dockerContainerName": "adsense-db",
    "host": "127.0.0.1",
    "port": 5432,
    "name": "adsense_publishing",
    "user": "postgres"
  },
  "browser": {
    "autoOpen": true,
    "url": "http://127.0.0.1:3000"
  }
}
```

### Environment Files

| Service | File | Purpose |
|---------|------|---------|
| Backend | `services/api/.env` | Database URL, secrets, CORS |
| Frontend | `oxy-nextjs-brand-integration/.env.local` | API URL, site config |

**Never commit actual secrets to version control.** Use `.env.example` files as templates.

## Service URLs

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000/api/v1 |
| API Docs (Swagger) | http://localhost:8000/docs |
| Health Check | http://localhost:8000/health |

## Logs

All logs are in the `logs/` directory:

| Log File | Contents |
|----------|----------|
| `launcher.log` | Launcher orchestration events |
| `backend.log` | FastAPI stdout/stderr |
| `frontend.log` | Next.js stdout/stderr |
| `launcher-pids.json` | Process tracking for clean stops |

## Troubleshooting

### Port Already in Use

```
Port 8000 is already in use
Port 3000 is already in use
```

**Solution:** The launcher tracks its own processes. Use `STOP.bat` to clean up, or manually kill the process:
```powershell
# Find process on port
netstat -ano | findstr :8000
# Kill by PID
taskkill /PID <PID> /F
```

### Database Connection Failed

```
Database connection test failed
```

**Checklist:**
1. Docker is running: `docker ps`
2. Container is healthy: `docker ps --filter name=adsense-db`
3. Port 5432 is accessible: `Test-NetConnection localhost -Port 5432`
4. Check `.env` has correct DATABASE_URL

### Backend Won't Start

```
Failed to start backend process
```

**Common causes:**
1. Python venv missing or corrupted → Recreate venv
2. Port 8000 occupied → Use `STOP.bat` or kill process
3. Missing dependencies → Run `services/api/.venv/Scripts/pip install -r services/api/requirements.txt`
4. Application Control Policy blocking DLLs → See "Known Issue" above

### Frontend Won't Start

```
Failed to start frontend process
```

**Common causes:**
1. `node_modules` missing → Run `npm ci` in frontend directory
2. Port 3000 occupied → Use `STOP.bat` or kill process
3. Node.js version mismatch → Use Node.js 18+ LTS

### Migrations Failed

```
Migration failed with exit code 1
```

**Solutions:**
1. Check database is running and accessible
2. Check `.env` DATABASE_URL is correct
3. Run manually: `services/api/.venv/Scripts/python -m alembic upgrade head`
4. If schema conflicts, consider: `alembic downgrade base && alembic upgrade head` (⚠️ destroys data)

## Architecture

```
START.bat/STOP.bat/RESTART.bat/STATUS.bat
    │
    ▼
scripts/*.ps1 (PowerShell implementation)
    │
    ├── OxyLauncherLib.psm1 (Shared functions)
    ├── check-dependencies.ps1
    ├── check-database.ps1
    ├── health-check.ps1
    ├── start.ps1
    ├── stop.ps1
    ├── restart.ps1
    └── status.ps1
    │
    ▼
Process Tracking (logs/launcher-pids.json)
    │
    ├── Backend PID → FastAPI (uvicorn)
    └── Frontend PID → Next.js (npm run dev)
```

## Security

- ✅ No hardcoded credentials
- ✅ No automatic database reset/destructive operations
- ✅ No unrestricted process termination (only launcher-owned PIDs)
- ✅ No unnecessary Administrator requirement
- ✅ Path validation before script execution
- ✅ Safe PowerShell execution with `-ExecutionPolicy Bypass` only for launcher scripts
- ✅ Preserves existing `.env` files
- ✅ No secrets in logs (passwords, tokens filtered)
- ✅ No automatic software installation without approval

## Advanced Usage

### Skip Specific Steps

```powershell
# Skip dependency check (faster subsequent starts)
.\scripts\start.ps1 -SkipDependencyCheck

# Skip database check
.\scripts\start.ps1 -SkipDatabaseCheck

# Skip migrations
.\scripts\start.ps1 -SkipMigrations

# Don't open browser
.\scripts\start.ps1 -SkipBrowser

# Auto-fix missing dependencies
.\scripts\start.ps1 -AutoFix
```

### Direct PowerShell Usage

```powershell
# Run individual checks
.\scripts\check-dependencies.ps1
.\scripts\check-database.ps1
.\scripts\health-check.ps1

# Stop with force
.\scripts\stop.ps1 -Force

# Status with details
.\scripts\status.ps1 -Verbose
```

## File Structure

```
oxy/
├── START.bat              # One-click start (double-click)
├── STOP.bat               # Stop services
├── RESTART.bat            # Restart services
├── STATUS.bat             # Show status
├── launcher.config.json   # Launcher configuration
├── scripts/
│   ├── OxyLauncherLib.psm1      # Shared library
│   ├── check-dependencies.ps1   # Dependency validation
│   ├── check-database.ps1       # Database connectivity
│   ├── health-check.ps1         # Service health checks
│   ├── start.ps1                # Main startup orchestration
│   ├── stop.ps1                 # Clean shutdown
│   ├── restart.ps1              # Restart orchestration
│   └── status.ps1               # Status display
├── logs/                  # Runtime logs (auto-created)
│   ├── launcher.log
│   ├── backend.log
│   ├── frontend.log
│   └── launcher-pids.json
├── services/api/          # FastAPI backend
│   ├── .venv/             # Python virtual environment
│   ├── .env               # Backend configuration
│   ├── requirements.txt   # Python dependencies
│   └── alembic/           # Database migrations
└── oxy-nextjs-brand-integration/  # Next.js frontend
    ├── .env.local         # Frontend configuration
    ├── package.json       # Node dependencies
    └── node_modules/      # Installed packages
```

## Support

For issues:
1. Check `logs/launcher.log` for detailed error messages
2. Run `STATUS.bat --verbose` for diagnostic info
3. Verify all prerequisites are installed
4. Check Windows Event Viewer for Application Control Policy blocks

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-19 | Initial implementation |