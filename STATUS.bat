@echo off
REM =====================================================================
REM OXY AdSense Publishing Network - Service Status
REM =====================================================================
REM This script displays the current status of all OXY services:
REM   - FastAPI backend (process + health check)
REM   - Next.js frontend (process + health check)
REM   - PostgreSQL database (Docker/Windows service + connection test)
REM   - Log files and PID tracking
REM =====================================================================

title OXY Development Launcher - STATUS

REM Detect project root dynamically
set "SCRIPT_DIR=%~dp0"
set "PROJECT_ROOT=%SCRIPT_DIR%"

if not exist "%PROJECT_ROOT%launcher.config.json" (
    echo.
    echo [ERROR] launcher.config.json not found in %PROJECT_ROOT%
    echo [ERROR] Please run STATUS.bat from the OXY project root directory.
    echo.
    pause
    exit /b 1
)

REM Check for watch flag
if "%~1"=="--watch" (
    powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%PROJECT_ROOT%scripts\status.ps1" -Watch
) else if "%~1"=="--verbose" (
    powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%PROJECT_ROOT%scripts\status.ps1" -Verbose
) else (
    powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%PROJECT_ROOT%scripts\status.ps1"
)

pause
exit /b %ERRORLEVEL%