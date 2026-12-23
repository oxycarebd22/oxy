@echo off
REM =====================================================================
REM OXY AdSense Publishing Network - One-Click Development Launcher
REM =====================================================================
REM This script starts the complete OXY development environment:
REM   1. Validates dependencies (Python, Node.js, Docker, etc.)
REM   2. Checks PostgreSQL database (Docker or Windows service)
REM   3. Runs database migrations (Alembic)
REM   4. Starts FastAPI backend on http://127.0.0.1:8000
REM   5. Starts Next.js frontend on http://127.0.0.1:3000
REM   6. Verifies health checks
REM   7. Opens browser to frontend
REM =====================================================================

title OXY Development Launcher - START

REM Detect project root dynamically
set "SCRIPT_DIR=%~dp0"
set "PROJECT_ROOT=%SCRIPT_DIR%"

REM Find launcher.config.json to confirm project root
if not exist "%PROJECT_ROOT%launcher.config.json" (
    echo.
    echo [ERROR] launcher.config.json not found in %PROJECT_ROOT%
    echo [ERROR] Please run START.bat from the OXY project root directory.
    echo.
    pause
    exit /b 1
)

echo.
echo =====================================================================
echo   OXY AdSense Publishing Network - Development Launcher
echo =====================================================================
echo.
echo Project Root: %PROJECT_ROOT%
echo.

REM Check PowerShell execution policy and run with bypass
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%PROJECT_ROOT%scripts\start.ps1"

set "EXIT_CODE=%ERRORLEVEL%"

echo.
if %EXIT_CODE% equ 0 (
    echo =====================================================================
    echo   OXY Development Environment Started Successfully!
    echo =====================================================================
) else (
    echo =====================================================================
    echo   OXY Startup Failed (Exit Code: %EXIT_CODE%)
    echo =====================================================================
    echo Check logs\launcher.log for details.
)

echo.
pause
exit /b %EXIT_CODE%