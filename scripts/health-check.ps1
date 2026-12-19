<# 
.SYNOPSIS
    Performs health checks on OXY backend and frontend services.

.DESCRIPTION
    Tests HTTP endpoints, verifies service responsiveness, and reports detailed status.
    Used by START, RESTART, and STATUS scripts.
#>

param(
    [string[]]$Services = @('backend', 'frontend', 'database'),
    [switch]$Verbose
)

Import-Module (Join-Path $PSScriptRoot "OxyLauncherLib.psm1") -Force
Initialize-Logging

Write-LauncherLog "=== Health Check Started ===" 'INFO'

$projectRoot = Get-ProjectRoot
$backendConfig = Get-Config "backend"
$frontendConfig = Get-Config "frontend"
$dbConfig = Get-Config "database"
$healthConfig = Get-Config "healthCheck"

$results = @{
    backend = @{ healthy = $false; details = @{} }
    frontend = @{ healthy = $false; details = @{} }
    database = @{ healthy = $false; details = @{} }
}

function Check-Backend {
    $url = "http://$($backendConfig.host):$($backendConfig.port)$($backendConfig.healthEndpoint)"
    Write-LauncherLog "Checking backend at $url" 'INFO'
    
    try {
        $response = Invoke-WebRequest -Uri $url -Method GET -TimeoutSec 10 -UseBasicParsing -ErrorAction Stop
        $results.backend.healthy = $response.StatusCode -eq 200
        $results.backend.details.statusCode = $response.StatusCode
        $results.backend.details.responseTime = $response.RawContentLength
        $results.backend.details.url = $url
        
        if ($results.backend.healthy) {
            $content = $response.Content | ConvertFrom-Json -ErrorAction SilentlyContinue
            $results.backend.details.body = $content
            $statusMsg = if ($content -and $content.status) { $content.status } else { 'ok' }
            Write-LauncherLog "Backend healthy: $statusMsg" 'SUCCESS'
        } else {
            Write-LauncherLog "Backend returned status $($response.StatusCode)" 'ERROR'
        }
    } catch {
        $results.backend.healthy = $false
        $results.backend.details.error = $_.Exception.Message
        Write-LauncherLog "Backend health check failed: $($_.Exception.Message)" 'ERROR'
    }
}

function Check-Frontend {
    $url = "http://$($frontendConfig.host):$($frontendConfig.port)$($frontendConfig.healthEndpoint)"
    Write-LauncherLog "Checking frontend at $url" 'INFO'
    
    try {
        $response = Invoke-WebRequest -Uri $url -Method GET -TimeoutSec 10 -UseBasicParsing -ErrorAction Stop
        $results.frontend.healthy = $response.StatusCode -eq 200
        $results.frontend.details.statusCode = $response.StatusCode
        $results.frontend.details.url = $url
        
        if ($results.frontend.healthy) {
            Write-LauncherLog "Frontend healthy (HTTP $($response.StatusCode))" 'SUCCESS'
        } else {
            Write-LauncherLog "Frontend returned status $($response.StatusCode)" 'ERROR'
        }
    } catch {
        $results.frontend.healthy = $false
        $results.frontend.details.error = $_.Exception.Message
        Write-LauncherLog "Frontend health check failed: $($_.Exception.Message)" 'ERROR'
    }
}

function Check-Database {
    Write-LauncherLog "Checking database connectivity..." 'INFO'
    
    $backendEnvPath = Join-Path $projectRoot (Get-Config "backend.envFile")
    $databaseUrl = $null
    if (Test-Path $backendEnvPath) {
        $envContent = Get-Content $backendEnvPath -Raw
        $match = [regex]::Match($envContent, 'DATABASE_URL="([^"]+)"')
        if ($match.Success) { $databaseUrl = $match.Groups[1].Value }
    }
    
    if (-not $databaseUrl) {
        $databaseUrl = "postgresql+psycopg://$($dbConfig.user):$($dbConfig.user)@$($dbConfig.host):$($dbConfig.port)/$($dbConfig.name)"
    }
    
    if ($databaseUrl -match 'postgresql\+psycopg://([^:]+):([^@]+)@([^:]+):(\d+)/(.+)') {
        $dbHost = $matches[3]
        $port = [int]$matches[4]
        $db = $matches[5]
        $user = $matches[1]
        $pass = $matches[2]
        
        # If using Docker and host is host.docker.internal, use localhost for host machine connections
        if ($dbHost -eq 'host.docker.internal') {
            $dbHost = '127.0.0.1'
        }
        
        $results.database.details.host = $dbHost
        $results.database.details.port = $port
        $results.database.details.database = $db
        
        # Test port
        if (Test-Port -Host $dbHost -Port $port) {
            $results.database.details.portOpen = $true
            
            # Test actual connection via docker exec
            $dbConfig = Get-Config "database"
            if (Test-Command "docker") {
                $container = docker ps --filter "name=$($dbConfig.dockerContainerName)" --format "{{.Names}}" 2>&1
                if ($container -and $container.Trim()) {
                    $cmd = "psql -U $user -d $db -c 'SELECT version()'"
                    $result = docker exec -i $container.Trim() sh -c $cmd 2>&1
                    if ($LASTEXITCODE -eq 0) {
                        $results.database.healthy = $true
                        $results.database.details.version = $result[0]
                        Write-LauncherLog "Database healthy: $($result[0])" 'SUCCESS'
                    } else {
                        $results.database.details.error = $result[0]
                        Write-LauncherLog "Database connection failed: $($result[0])" 'ERROR'
                    }
                } else {
                    $results.database.details.error = "Docker container not found"
                    Write-LauncherLog "Docker container not found" 'WARN'
                }
            } else {
                $results.database.details.error = "Docker not available"
                Write-LauncherLog "Cannot test database: Docker not available" 'WARN'
            }
        } else {
            $results.database.details.portOpen = $false
            $results.database.details.error = "Port $port not accessible on $dbHost"
            Write-LauncherLog "Database port $port not accessible on $dbHost" 'ERROR'
        }
    }
}

# Run checks
if ($Services -contains 'backend') { Check-Backend }
if ($Services -contains 'frontend') { Check-Frontend }
if ($Services -contains 'database') { Check-Database }

# Output summary
Write-LauncherLog "=== Health Check Summary ===" 'INFO'
$overallHealthy = $true
foreach ($svc in $Services) {
    $status = if ($results[$svc].healthy) { "HEALTHY" } else { "UNHEALTHY" }
    $color = if ($results[$svc].healthy) { 'Green' } else { 'Red' }
    Write-Host "  ${svc}: " -NoNewline
    Write-Host $status -ForegroundColor $color
    if (-not $results[$svc].healthy) { $overallHealthy = $false }
    
    if ($Verbose -and $results[$svc].details) {
        foreach ($key in $results[$svc].details.Keys) {
            Write-Host "    ${key}: $($results[$svc].details[$key])" -ForegroundColor Gray
        }
    }
}

Write-LauncherLog "=== Health Check Complete ===" 'INFO'
if ($overallHealthy) { exit 0 } else { exit 1 }