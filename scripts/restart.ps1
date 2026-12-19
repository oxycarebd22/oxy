<# 
.SYNOPSIS
    Restarts the OXY development environment.

.DESCRIPTION
    Performs a clean stop of launcher-managed processes, then starts them again.
    Preserves configuration and database state.
#>

param(
    [switch]$SkipDependencyCheck,
    [switch]$SkipDatabaseCheck,
    [switch]$SkipMigrations,
    [switch]$SkipBrowser,
    [switch]$AutoFix
)

Import-Module (Join-Path $PSScriptRoot "OxyLauncherLib.psm1") -Force
Initialize-Logging

Write-LauncherLog "=== OXY Restart Started ===" 'INFO'

# Stop existing processes
Write-LauncherLog "--- Stopping existing services ---" 'INFO'
& (Join-Path $PSScriptRoot "stop.ps1") -Force
$stopCode = $LASTEXITCODE

if ($stopCode -ne 0) {
    Write-LauncherLog "Stop had issues, continuing with restart..." 'WARN'
}

# Wait a moment for ports to be released
Start-Sleep -Seconds 2

# Start fresh
Write-LauncherLog "--- Starting services ---" 'INFO'
& (Join-Path $PSScriptRoot "start.ps1") `
    -SkipDependencyCheck:$SkipDependencyCheck `
    -SkipDatabaseCheck:$SkipDatabaseCheck `
    -SkipMigrations:$SkipMigrations `
    -SkipBrowser:$SkipBrowser `
    -AutoFix:$AutoFix

exit $LASTEXITCODE