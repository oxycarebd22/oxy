@echo off
REM =====================================================================
REM OXY AdSense Publishing Network - Stop Development Environment
REM =====================================================================
REM This script stops only the processes started by the OXY launcher:
REM   - FastAPI backend
REM   - Next.js frontend
REM Does NOT stop PostgreSQL or other system services.
REM =====================================================================

title OXY Development Launcher - STOP

REM Detect project root dynamically
set "SCRIPT_DIR=%~dp0"
set "PROJECT_ROOT=%SCRIPT_DIR%"

if not exist "%PROJECT_ROOT%launcher.config.json" (
    echo.
    echo [ERROR] launcher.config.json not found in %PROJECT_ROOT%
    echo [ERROR] Please run STOP.bat from the OXY project root directory.
    echo.
    pause
    exit /b 1
)

echo.
echo =====================================================================
echo   OXY AdSense Publishing Network - Stopping Services
echo =====================================================================
echo.
echo Project Root: %PROJECT_ROOT%
echo.

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%PROJECT_ROOT%scripts\stop.ps1" -Force

set EXIT_CODE=%ERRORLEVEL%

echo.
if %EXIT_CODE% equ 0 (
    echo =====================================================================
    echo   OXY Services Stopped Successfully
    echo =====================================================================
) else (
    echo =====================================================================
    echo   Some Services Could Not Be Stopped (Exit Code: %EXIT_CODE%)
    echo =====================================================================
    echo Check logs\launcher.log for details.
)

echo.
pause
exit /b %EXIT_CODE%