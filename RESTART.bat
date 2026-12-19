@echo off
REM =====================================================================
REM OXY AdSense Publishing Network - Restart Development Environment
REM =====================================================================
REM This script performs a clean restart of the OXY development environment:
REM   1. Stops launcher-managed processes (backend, frontend)
REM   2. Waits for ports to be released
REM   3. Starts the complete environment (same as START.bat)
REM =====================================================================

title OXY Development Launcher - RESTART

REM Detect project root dynamically
set "SCRIPT_DIR=%~dp0"
set "PROJECT_ROOT=%SCRIPT_DIR%"

if not exist "%PROJECT_ROOT%launcher.config.json" (
    echo.
    echo [ERROR] launcher.config.json not found in %PROJECT_ROOT%
    echo [ERROR] Please run RESTART.bat from the OXY project root directory.
    echo.
    pause
    exit /b 1
)

echo.
echo =====================================================================
echo   OXY AdSense Publishing Network - Restarting Environment
echo =====================================================================
echo.
echo Project Root: %PROJECT_ROOT%
echo.

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%PROJECT_ROOT%scripts\restart.ps1"

set EXIT_CODE=%ERRORLEVEL%

echo.
if %EXIT_CODE% equ 0 (
    echo =====================================================================
    echo   OXY Development Environment Restarted Successfully!
    echo =====================================================================
) else (
    echo =====================================================================
    echo   OXY Restart Failed (Exit Code: %EXIT_CODE%)
    echo =====================================================================
    echo Check logs\launcher.log for details.
)

echo.
pause
exit /b %EXIT_CODE%