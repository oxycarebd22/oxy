<# 
.SYNOPSIS
    Displays the current status of OXY services.

.DESCRIPTION
    Shows backend, frontend, and database status with detailed information.
    Uses both PID tracking and live health checks.
#>

param(
    [switch]$Verbose,
    [switch]$Watch
)

Import-Module (Join-Path $PSScriptRoot "OxyLauncherLib.psm1") -Force
Initialize-Logging

function Show-Status {
    Clear-Host
    Write-Host "===========================================" -ForegroundColor Cyan
    Write-Host "  OXY AdSense Publishing Network - Status" -ForegroundColor Cyan
    Write-Host "===========================================" -ForegroundColor Cyan
    Write-Host ""
    
    $projectRoot = Get-ProjectRoot
    $backendConfig = Get-Config "backend"
    $frontendConfig = Get-Config "frontend"
    $dbConfig = Get-Config "database"
    
    $pids = Load-PidFile
    
    # Backend Status
    Write-Host "BACKEND (FastAPI)" -ForegroundColor Yellow
    Write-Host "  Config: $($backendConfig.host):$($backendConfig.port)" -ForegroundColor Gray
    
    $backendInfo = $pids["backend"]
    if ($backendInfo) {
        $alive = Is-ProcessAlive $backendInfo.ProcessId
        if ($alive) {
            Write-Host "  Process: RUNNING (PID $($backendInfo.ProcessId))" -ForegroundColor Green
            Write-Host "  Started: $($backendInfo.StartTime)" -ForegroundColor Gray
            Write-Host "  Command: $($backendInfo.CommandLine)" -ForegroundColor Gray
        } else {
            Write-Host "  Process: DEAD (PID $($backendInfo.ProcessId) not found)" -ForegroundColor Red
        }
    } else {
        Write-Host "  Process: NOT TRACKED" -ForegroundColor Yellow
    }
    
    # Live health check
    $backendUrl = "http://$($backendConfig.host):$($backendConfig.port)$($backendConfig.healthEndpoint)"
    try {
        $response = Invoke-WebRequest -Uri $backendUrl -Method GET -TimeoutSec 5 -UseBasicParsing -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            Write-Host "  Health:  HEALTHY" -ForegroundColor Green
            if ($Verbose) {
                $content = $response.Content | ConvertFrom-Json -ErrorAction SilentlyContinue
                Write-Host "  Response: $($content | ConvertTo-Json -Depth 3)" -ForegroundColor Gray
            }
        } else {
            Write-Host "  Health:  UNHEALTHY (HTTP $($response.StatusCode))" -ForegroundColor Red
        }
    } catch {
        Write-Host "  Health:  UNREACHABLE" -ForegroundColor Red
        if ($Verbose) { Write-Host "  Error: $($_.Exception.Message)" -ForegroundColor Gray }
    }
    Write-Host ""
    
    # Frontend Status
    Write-Host "FRONTEND (Next.js)" -ForegroundColor Yellow
    Write-Host "  Config: $($frontendConfig.host):$($frontendConfig.port)" -ForegroundColor Gray
    
    $frontendInfo = $pids["frontend"]
    if ($frontendInfo) {
        $alive = Is-ProcessAlive $frontendInfo.ProcessId
        if ($alive) {
            Write-Host "  Process: RUNNING (PID $($frontendInfo.ProcessId))" -ForegroundColor Green
            Write-Host "  Started: $($frontendInfo.StartTime)" -ForegroundColor Gray
            Write-Host "  Command: $($frontendInfo.CommandLine)" -ForegroundColor Gray
        } else {
            Write-Host "  Process: DEAD (PID $($frontendInfo.ProcessId) not found)" -ForegroundColor Red
        }
    } else {
        Write-Host "  Process: NOT TRACKED" -ForegroundColor Yellow
    }
    
    # Live health check
    $frontendUrl = "http://$($frontendConfig.host):$($frontendConfig.port)$($frontendConfig.healthEndpoint)"
    try {
        $response = Invoke-WebRequest -Uri $frontendUrl -Method GET -TimeoutSec 5 -UseBasicParsing -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            Write-Host "  Health:  HEALTHY" -ForegroundColor Green
        } else {
            Write-Host "  Health:  UNHEALTHY (HTTP $($response.StatusCode))" -ForegroundColor Red
        }
    } catch {
        Write-Host "  Health:  UNREACHABLE" -ForegroundColor Red
        if ($Verbose) { Write-Host "  Error: $($_.Exception.Message)" -ForegroundColor Gray }
    }
    Write-Host ""
    
    # Database Status
    Write-Host "DATABASE (PostgreSQL)" -ForegroundColor Yellow
    Write-Host "  Config: $($dbConfig.host):$($dbConfig.port)/$($dbConfig.name)" -ForegroundColor Gray
    
    # Check Docker
    $dockerRunning = $false
    if (Test-Command "docker") {
        $container = docker ps --filter "name=$($dbConfig.dockerContainerName)" --format "{{.Status}}" 2>&1
        if ($container -and $container -like "Up*") {
            $dockerRunning = $true
            Write-Host "  Docker:  RUNNING ($container)" -ForegroundColor Green
        } else {
            Write-Host "  Docker:  NOT RUNNING" -ForegroundColor Yellow
        }
    } else {
        Write-Host "  Docker:  NOT AVAILABLE" -ForegroundColor Gray
    }
    
    # Check Windows service
    $svcRunning = $false
    foreach ($name in $dbConfig.windowsServiceNames) {
        try {
            $svc = Get-Service -Name $name -ErrorAction Stop
            if ($svc.Status -eq 'Running') {
                $svcRunning = $true
                Write-Host "  Service: RUNNING ($($svc.DisplayName))" -ForegroundColor Green
                break
            }
        } catch { }
    }
    if (-not $svcRunning -and -not $dockerRunning) {
        Write-Host "  Service: NOT RUNNING" -ForegroundColor Yellow
    }
    
    # Port check
    if (Test-Port -Host $dbConfig.host -Port $dbConfig.port) {
        Write-Host "  Port:    OPEN" -ForegroundColor Green
    } else {
        Write-Host "  Port:    CLOSED" -ForegroundColor Red
    }
    
    # Live connection test
    $backendEnvPath = Join-Path $projectRoot (Get-Config "backend.envFile")
    $databaseUrl = $null
    if (Test-Path $backendEnvPath) {
        $envContent = Get-Content $backendEnvPath -Raw
        $match = [regex]::Match($envContent, 'DATABASE_URL="([^"]+)"')
        if ($match.Success) { $databaseUrl = $match.Groups[1].Value }
    }
    
    if ($databaseUrl -and $databaseUrl -match 'postgresql\+psycopg://([^:]+):([^@]+)@([^:]+):(\d+)/(.+)') {
        $dbHost = $matches[3]; $port = [int]$matches[4]; $db = $matches[5]; $user = $matches[1]; $pass = $matches[2]
        
        # If using Docker and host is host.docker.internal, use localhost for host machine connections
        if ($dbHost -eq 'host.docker.internal') {
            $dbHost = '127.0.0.1'
        }
        
        # Test actual connection via docker exec
        $dbConfig = Get-Config "database"
        if (Test-Command "docker") {
            $container = docker ps --filter "name=$($dbConfig.dockerContainerName)" --format "{{.Names}}" 2>&1
            if ($container -and $container.Trim()) {
                $cmd = "psql -U $user -d $db -c 'SELECT version()'"
                $result = docker exec -i $container.Trim() sh -c $cmd 2>&1
                if ($LASTEXITCODE -eq 0) {
                    Write-Host "  Connection: OK" -ForegroundColor Green
                    if ($Verbose) { Write-Host "  Version: $($result[0])" -ForegroundColor Gray }
                } else {
                    Write-Host "  Connection: FAILED" -ForegroundColor Red
                    if ($Verbose) { Write-Host "  Error: $($result[0])" -ForegroundColor Gray }
                }
            } else {
                Write-Host "  Connection: FAILED (Docker container not found)" -ForegroundColor Red
            }
        } else {
            Write-Host "  Connection: FAILED (Docker not available)" -ForegroundColor Red
        }
    }
    Write-Host ""
    
    # Logs
    Write-Host "LOG FILES" -ForegroundColor Yellow
    $logDir = Join-Path $projectRoot "logs"
    foreach ($log in @("launcher.log", "backend.log", "frontend.log")) {
        $path = Join-Path $logDir $log
        if (Test-Path $path) {
            $size = (Get-Item $path).Length
            $kb = [math]::Round($size / 1024, 1)
            Write-Host "  ${log}: $kb KB" -ForegroundColor Gray
        } else {
            Write-Host "  ${log}: NOT FOUND" -ForegroundColor Gray
        }
    }
    Write-Host ""
    
    # PID File
    Write-Host "PID TRACKING" -ForegroundColor Yellow
    if ($pids.Count -gt 0) {
        foreach ($key in $pids.Keys) {
            $info = $pids[$key]
            $alive = Is-ProcessAlive $info.ProcessId
            $status = if ($alive) { "ALIVE" } else { "DEAD" }
            $color = if ($alive) { "Green" } else { "Red" }
            Write-Host "  ${key}: PID $($info.ProcessId) [$status]" -ForegroundColor $color
        }
    } else {
        Write-Host "  No tracked processes" -ForegroundColor Gray
    }
    Write-Host ""
    Write-Host "===========================================" -ForegroundColor Cyan
    Write-Host "  Updated: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')" -ForegroundColor Gray
    Write-Host "===========================================" -ForegroundColor Cyan
}

# Main
if ($Watch) {
    while ($true) {
        Show-Status
        Start-Sleep -Seconds 5
    }
} else {
    Show-Status
}

exit 0