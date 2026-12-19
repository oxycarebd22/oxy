<# 
.SYNOPSIS
    Starts the complete OXY development environment.

.DESCRIPTION
    Orchestrates the full startup sequence: dependency checks, database validation,
    migrations, backend startup, frontend startup, and health verification.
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

Write-LauncherLog "=== OXY Startup Started ===" 'INFO'
Write-LauncherLog "Project: OXY AdSense Publishing Network" 'INFO'

$projectRoot = Get-ProjectRoot
$backendConfig = Get-Config "backend"
$frontendConfig = Get-Config "frontend"
$dbConfig = Get-Config "database"
$alembicConfig = Get-Config "alembic"
$healthConfig = Get-Config "healthCheck"
$browserConfig = Get-Config "browser"

$overallSuccess = $true

# Step 1: Dependency Check
if (-not $SkipDependencyCheck) {
    Write-LauncherLog "--- Step 1: Dependency Check ---" 'INFO'
    $depResult = & (Join-Path $PSScriptRoot "check-dependencies.ps1") -AutoFix:$AutoFix
    if ($LASTEXITCODE -ne 0) {
        Write-LauncherLog "Dependency check failed" 'ERROR'
        $overallSuccess = $false
    }
}

# Step 2: Database Check
if ($overallSuccess -and -not $SkipDatabaseCheck) {
    Write-LauncherLog "--- Step 2: Database Check ---" 'INFO'
    $dbResult = & (Join-Path $PSScriptRoot "check-database.ps1") -AutoStart:$AutoFix
    if ($LASTEXITCODE -ne 0) {
        Write-LauncherLog "Database check failed" 'ERROR'
        $overallSuccess = $false
    }
}

# Step 3: Run Migrations
if ($overallSuccess -and -not $SkipMigrations) {
    Write-LauncherLog "--- Step 3: Database Migrations ---" 'INFO'
    
    $alembicDir = Join-Path $projectRoot $alembicConfig.directory
    $venvPython = Join-Path (Join-Path $projectRoot $backendConfig.venvDirectory) "Scripts\python.exe"
    
    Write-LauncherLog "Running: python -m alembic upgrade head" 'INFO'
    Push-Location $alembicDir
    $migrationOutput = & $venvPython -m alembic upgrade head 2>&1
    $migrationCode = $LASTEXITCODE
    Pop-Location
    
    foreach ($line in $migrationOutput) {
        Write-LauncherLog "  $line" 'DEBUG'
    }
    
    if ($migrationCode -eq 0) {
        Write-LauncherLog "Migrations completed successfully" 'SUCCESS'
    } else {
        Write-LauncherLog "Migration failed with exit code $migrationCode" 'ERROR'
        $overallSuccess = $false
    }
}

# Step 4: Start Backend
if ($overallSuccess) {
    Write-LauncherLog "--- Step 4: Starting Backend ---" 'INFO'
    
    $backendDir = Join-Path $projectRoot $backendConfig.directory
    $venvPython = Join-Path (Join-Path $projectRoot $backendConfig.venvDirectory) "Scripts\python.exe"
    
    # Check if port is already in use
    if (Test-Port -Host $backendConfig.host -Port $backendConfig.port) {
        Write-LauncherLog "Port $($backendConfig.port) is already in use" 'WARN'
        $existing = Get-ProcessInfo "backend"
        if ($existing -and (Is-ProcessAlive $existing.ProcessId)) {
            Write-LauncherLog "Backend appears to be already running (PID $($existing.ProcessId))" 'INFO'
        } else {
            Write-LauncherLog "Port occupied by unknown process. Cannot start backend." 'ERROR'
            $overallSuccess = $false
        }
    }
    
    if ($overallSuccess) {
        # Load backend .env for environment variables
        $backendEnvPath = Join-Path $projectRoot $backendConfig.envFile
        $envVars = @{}
        if (Test-Path $backendEnvPath) {
            $envContent = Get-Content $backendEnvPath -Raw
            $lines = $envContent -split "`r?`n"
            foreach ($line in $lines) {
                $line = $line.Trim()
                if ($line -and -not $line.StartsWith('#')) {
                    $parts = $line -split '=', 2
                    if ($parts.Count -eq 2) {
                        $key = $parts[0].Trim()
                        $value = $parts[1].Trim().Trim('"')
                        $envVars[$key] = $value
                    }
                }
            }
        }
        
        # Ensure Python path includes the backend directory
        $envVars['PYTHONPATH'] = $backendDir
        
        $backendProcess = Start-ServiceProcess `
            -ServiceName "backend" `
            -WorkingDirectory $backendDir `
            -Command $venvPython `
            -Arguments @("-m", "uvicorn", "app.main:app", "--reload", "--host", $backendConfig.host, "--port", $backendConfig.port.ToString()) `
            -LogFile (Join-Path $projectRoot "logs\backend.log") `
            -EnvironmentVariables $envVars
        
        if ($backendProcess) {
            Write-LauncherLog "Backend process started, waiting for health check..." 'INFO'
            $healthUrl = "http://$($backendConfig.host):$($backendConfig.port)$($backendConfig.healthEndpoint)"
            if (Wait-ForHealthEndpoint -Name "Backend" -Url $healthUrl -TimeoutSeconds $healthConfig.backendTimeoutSeconds -RetryIntervalSeconds $healthConfig.retryIntervalSeconds) {
                Write-LauncherLog "Backend is healthy and ready" 'SUCCESS'
            } else {
                Write-LauncherLog "Backend health check failed" 'ERROR'
                $overallSuccess = $false
                Stop-TrackedProcess -ServiceName "backend"
            }
        } else {
            $overallSuccess = $false
        }
    }
}

# Step 5: Start Frontend
if ($overallSuccess) {
    Write-LauncherLog "--- Step 5: Starting Frontend ---" 'INFO'
    
    $frontendDir = Join-Path $projectRoot $frontendConfig.directory
    
    # Check if port is already in use
    if (Test-Port -Host $frontendConfig.host -Port $frontendConfig.port) {
        Write-LauncherLog "Port $($frontendConfig.port) is already in use" 'WARN'
        $existing = Get-ProcessInfo "frontend"
        if ($existing -and (Is-ProcessAlive $existing.ProcessId)) {
            Write-LauncherLog "Frontend appears to be already running (PID $($existing.ProcessId))" 'INFO'
        } else {
            Write-LauncherLog "Port occupied by unknown process. Cannot start frontend." 'ERROR'
            $overallSuccess = $false
        }
    }
    
    if ($overallSuccess) {
        # Load frontend .env.local
        $frontendEnvPath = Join-Path $projectRoot $frontendConfig.envFile
        $envVars = @{}
        if (Test-Path $frontendEnvPath) {
            $envContent = Get-Content $frontendEnvPath -Raw
            $lines = $envContent -split "`r?`n"
            foreach ($line in $lines) {
                $line = $line.Trim()
                if ($line -and -not $line.StartsWith('#')) {
                    $parts = $line -split '=', 2
                    if ($parts.Count -eq 2) {
                        $key = $parts[0].Trim()
                        $value = $parts[1].Trim().Trim('"')
                        $envVars[$key] = $value
                    }
                }
            }
        }
        
        # Ensure PATH includes node_modules/.bin
        $envVars['PATH'] = "$frontendDir\node_modules\.bin;$($env:PATH)"
        
        # Use full path to next.cmd for reliability on Windows
        $nextCmd = Join-Path $frontendDir "node_modules\.bin\next.cmd"
        if (-not (Test-Path $nextCmd)) {
            Write-LauncherLog "next.cmd not found at $nextCmd" 'ERROR'
            $overallSuccess = $false
        } else {
            $frontendProcess = Start-ServiceProcess `
                -ServiceName "frontend" `
                -WorkingDirectory $frontendDir `
                -Command $nextCmd `
                -Arguments @("dev") `
                -LogFile (Join-Path $projectRoot "logs\frontend.log") `
                -EnvironmentVariables $envVars
        }
        
        if ($frontendProcess) {
            Write-LauncherLog "Frontend process started, waiting for availability..." 'INFO'
            $healthUrl = "http://$($frontendConfig.host):$($frontendConfig.port)$($frontendConfig.healthEndpoint)"
            if (Wait-ForHealthEndpoint -Name "Frontend" -Url $healthUrl -TimeoutSeconds $healthConfig.frontendTimeoutSeconds -RetryIntervalSeconds $healthConfig.retryIntervalSeconds) {
                Write-LauncherLog "Frontend is available" 'SUCCESS'
            } else {
                Write-LauncherLog "Frontend health check failed" 'ERROR'
                $overallSuccess = $false
                Stop-TrackedProcess -ServiceName "frontend"
            }
        } else {
            $overallSuccess = $false
        }
    }
}

# Step 6: Final Verification
if ($overallSuccess) {
    Write-LauncherLog "--- Step 6: Final Verification ---" 'INFO'
    
    # Run health check on all services
    $healthResult = & (Join-Path $PSScriptRoot "health-check.ps1") -Services @('backend', 'frontend', 'database')
    if ($LASTEXITCODE -ne 0) {
        Write-LauncherLog "Final health check failed" 'ERROR'
        $overallSuccess = $false
    }
}

# Step 7: Open Browser
if ($overallSuccess -and -not $SkipBrowser -and $browserConfig.autoOpen) {
    Write-LauncherLog "--- Step 7: Opening Browser ---" 'INFO'
    $url = $browserConfig.url
    Write-LauncherLog "Opening $url" 'INFO'
    Start-Process $url
}

# Summary
Write-LauncherLog "=== OXY Startup Complete ===" 'INFO'
if ($overallSuccess) {
    Write-LauncherLog "" 'INFO'
    Write-LauncherLog "=========================================" 'SUCCESS'
    Write-LauncherLog "  OXY Development Environment READY" 'SUCCESS'
    Write-LauncherLog "=========================================" 'SUCCESS'
    Write-LauncherLog "  Backend:  http://$($backendConfig.host):$($backendConfig.port)" 'INFO'
    Write-LauncherLog "  Frontend: http://$($frontendConfig.host):$($frontendConfig.port)" 'INFO'
    Write-LauncherLog "  API Docs: http://$($backendConfig.host):$($backendConfig.port)/docs" 'INFO'
    Write-LauncherLog "  Press Ctrl+C in this window to stop all services" 'INFO'
    Write-LauncherLog "  Or run STOP.bat from another terminal" 'INFO'
    
    # Keep script running to maintain child processes
    Write-LauncherLog "Services running. Waiting for shutdown signal..." 'INFO'
    try {
        while ($true) {
            Start-Sleep -Seconds 5
            # Verify processes are still alive
            $backendInfo = Get-ProcessInfo "backend"
            $frontendInfo = Get-ProcessInfo "frontend"
            
            if ($backendInfo -and -not (Is-ProcessAlive $backendInfo.ProcessId)) {
                Write-LauncherLog "Backend process died unexpectedly" 'ERROR'
                break
            }
            if ($frontendInfo -and -not (Is-ProcessAlive $frontendInfo.ProcessId)) {
                Write-LauncherLog "Frontend process died unexpectedly" 'ERROR'
                break
            }
        }
    } catch {
        Write-LauncherLog "Shutdown signal received" 'INFO'
    }
    
    # Cleanup on exit
    Stop-TrackedProcess -ServiceName "backend"
    Stop-TrackedProcess -ServiceName "frontend"
} else {
    Write-LauncherLog "=========================================" 'ERROR'
    Write-LauncherLog "  OXY Startup FAILED" 'ERROR'
    Write-LauncherLog "=========================================" 'ERROR'
    Write-LauncherLog "Check logs/launcher.log for details" 'INFO'
    
    # Cleanup on failure
    Stop-TrackedProcess -ServiceName "backend"
    Stop-TrackedProcess -ServiceName "frontend"
}

if ($overallSuccess) { exit 0 } else { exit 1 }