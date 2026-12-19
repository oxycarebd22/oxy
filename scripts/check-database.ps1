<# 
.SYNOPSIS
    Validates PostgreSQL database connectivity for OXY.

.DESCRIPTION
    Checks Docker container or Windows service for PostgreSQL, validates connection
    using backend configuration, and ensures database is ready for migrations.
#>

param(
    [switch]$AutoStart
)

Import-Module (Join-Path $PSScriptRoot "OxyLauncherLib.psm1") -Force
Initialize-Logging

Write-LauncherLog "=== Database Check Started ===" 'INFO'

$projectRoot = Get-ProjectRoot
$dbConfig = Get-Config "database"
$backendEnvPath = Join-Path $projectRoot (Get-Config "backend.envFile")

# Load DATABASE_URL from .env
$databaseUrl = $null
if (Test-Path $backendEnvPath) {
    $envContent = Get-Content $backendEnvPath -Raw
    $match = [regex]::Match($envContent, 'DATABASE_URL="([^"]+)"')
    if ($match.Success) {
        $databaseUrl = $match.Groups[1].Value
        Write-LauncherLog "Found DATABASE_URL in .env" 'DEBUG'
    }
}

if (-not $databaseUrl) {
    Write-LauncherLog "DATABASE_URL not found in .env, using config defaults" 'WARN'
    $databaseUrl = "postgresql+psycopg://$($dbConfig.user):$($dbConfig.user)@$($dbConfig.host):$($dbConfig.port)/$($dbConfig.name)"
}

# Parse connection details from URL
$parsed = @{}
if ($databaseUrl -match 'postgresql\+psycopg://([^:]+):([^@]+)@([^:]+):(\d+)/(.+)') {
    $parsed.User = $matches[1]
    $parsed.Password = $matches[2]
    $parsed.Host = $matches[3]
    $parsed.Port = [int]$matches[4]
    $parsed.Database = $matches[5]
    Write-LauncherLog "Parsed DB connection: $($parsed.Host):$($parsed.Port)/$($parsed.Database)" 'DEBUG'
    
    # If using Docker and host is host.docker.internal, use localhost for host machine connections
    if ($parsed.Host -eq 'host.docker.internal') {
        $parsed.Host = '127.0.0.1'
        Write-LauncherLog "Adjusted host to 127.0.0.1 for local connection" 'DEBUG'
    }
} else {
    Write-LauncherLog "Could not parse DATABASE_URL: $databaseUrl" 'ERROR'
    exit 1
}

function Check-DockerPostgres {
    param([string]$ContainerName)
    Write-LauncherLog "Checking Docker container: $ContainerName" 'INFO'
    
    if (-not (Test-Command "docker")) {
        Write-LauncherLog "Docker not available" 'WARN'
        return $false
    }
    
    $container = docker ps -a --filter "name=$ContainerName" --format "{{.Names}}\t{{.Status}}" 2>&1
    if (-not $container -or -not $container.Trim()) {
        Write-LauncherLog "Container $ContainerName not found" 'WARN'
        return $false
    }
    
    $lines = $container -split "`r?`n"
    foreach ($line in $lines) {
        if ($line.Trim()) {
            $parts = $line -split "`t"
            $name = $parts[0]
            $status = $parts[1]
            Write-LauncherLog ("Container {0}: {1}" -f $name, $status) 'INFO'
            if ($status -like "Up*" -or $status -like "*healthy*") {
                return $true
            }
        }
    }
    return $false
}

function Start-DockerPostgres {
    param([string]$ContainerName)
    Write-LauncherLog "Starting Docker container: $ContainerName" 'INFO'
    $result = docker start $ContainerName 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-LauncherLog "Container start command issued" 'SUCCESS'
        return $true
    } else {
        Write-LauncherLog "Failed to start container: $result" 'ERROR'
        return $false
    }
}

function Check-WindowsServicePostgres {
    param([string[]]$ServiceNames)
    Write-LauncherLog "Checking Windows PostgreSQL services..." 'INFO'
    
    foreach ($name in $ServiceNames) {
        try {
            $svc = Get-Service -Name $name -ErrorAction Stop
            Write-LauncherLog "Found service: $($svc.DisplayName) ($($svc.Name)) - $($svc.Status)" 'INFO'
            if ($svc.Status -eq 'Running') {
                return $true
            }
            return $false
        } catch {
            # Service not found, continue
        }
    }
    Write-LauncherLog "No known PostgreSQL Windows service found" 'WARN'
    return $false
}

function Start-WindowsServicePostgres {
    param([string[]]$ServiceNames)
    Write-LauncherLog "Attempting to start PostgreSQL Windows service..." 'INFO'
    
    foreach ($name in $ServiceNames) {
        try {
            $svc = Get-Service -Name $name -ErrorAction Stop
            if ($svc.Status -ne 'Running') {
                Write-LauncherLog "Starting service: $($svc.DisplayName)" 'INFO'
                Start-Service -Name $name -ErrorAction Stop
                $waited = 0
                while ($waited -lt 30 -and (Get-Service -Name $name).Status -ne 'Running') {
                    Start-Sleep -Seconds 1
                    $waited++
                }
                if ((Get-Service -Name $name).Status -eq 'Running') {
                    Write-LauncherLog "Service started successfully" 'SUCCESS'
                    return $true
                }
            } else {
                Write-LauncherLog "Service already running" 'SUCCESS'
                return $true
            }
        } catch {
            # Continue to next service name
        }
    }
    Write-LauncherLog "Could not start any PostgreSQL Windows service" 'ERROR'
    return $false
}

function Test-DatabaseConnection {
    param(
        [string]$DbHost,
        [int]$Port,
        [string]$Database,
        [string]$User,
        [string]$Password
    )
    
    Write-LauncherLog ("Testing database connection to {0}:{1}/{2}..." -f $DbHost, $Port, $Database) 'INFO'
    
    # Try using docker exec (most reliable when using Docker)
    $dbConfig = Get-Config "database"
    if (Test-Command "docker") {
        $container = docker ps --filter "name=$($dbConfig.dockerContainerName)" --format "{{.Names}}" 2>&1
        if ($container -and $container.Trim()) {
            Write-LauncherLog "Testing connection via docker exec..." 'DEBUG'
            $cmd = "psql -U $User -d $Database -c 'SELECT 1'"
            $result = docker exec -i $container.Trim() sh -c $cmd 2>&1
            if ($LASTEXITCODE -eq 0) {
                Write-LauncherLog "Database connection successful (docker exec)" 'SUCCESS'
                return $true
            }
            Write-LauncherLog "docker exec connection failed: $result" 'DEBUG'
        }
    }
    
    # Try using psql if available
    if (Test-Command "psql") {
        $env:PGPASSWORD = $Password
        $result = psql -h $DbHost -p $Port -U $User -d $Database -c "SELECT 1" 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-LauncherLog "Database connection successful (psql)" 'SUCCESS'
            return $true
        }
        Write-LauncherLog "psql connection failed: $result" 'DEBUG'
    }
    
    # Try using Python/psycopg
    $venvPython = Join-Path (Join-Path $projectRoot (Get-Config "backend.venvDirectory")) "Scripts\python.exe"
    if (Test-Path $venvPython) {
        $script = @"
import psycopg
try:
    conn = psycopg.connect(
        host='$DbHost', port=$Port, dbname='$Database',
        user='$User', password='$Password', connect_timeout=10
    )
    conn.execute('SELECT 1')
    conn.close()
    print('OK')
except Exception as e:
    print(f'ERROR: {e}')
    exit(1)
"@
        $result = & $venvPython -c $script 2>&1
        if ($result -like "*OK*") {
            Write-LauncherLog "Database connection successful (Python/psycopg)" 'SUCCESS'
            return $true
        }
        Write-LauncherLog "Python connection failed: $result" 'DEBUG'
    }
    
    # Try .NET
    try {
        Add-Type -AssemblyName System.Data
        $connStr = "Host=$DbHost;Port=$Port;Database=$Database;Username=$User;Password=$Password;Timeout=10;"
        $conn = New-Object Npgsql.NpgsqlConnection($connStr)
        $conn.Open()
        $conn.Close()
        Write-LauncherLog "Database connection successful (.NET)" 'SUCCESS'
        return $true
    } catch {
        Write-LauncherLog ".NET connection failed: $_" 'DEBUG'
    }
    
    Write-LauncherLog "All connection methods failed" 'ERROR'
    return $false
}

function Wait-ForDatabaseReady {
    param(
        [string]$DbHost,
        [int]$Port,
        [int]$TimeoutSeconds = 30
    )
    
    Write-LauncherLog ("Waiting for database to be ready on {0}:{1}..." -f $DbHost, $Port) 'INFO'
    $start = Get-Date
    while ($true) {
        $elapsed = (Get-Date) - $start
        if ($elapsed.TotalSeconds -ge $TimeoutSeconds) { break }
        if (Test-Port -Host $DbHost -Port $Port) {
            Write-LauncherLog "Database port is open" 'SUCCESS'
            # Give it a moment to fully initialize
            Start-Sleep -Seconds 2
            return $true
        }
        Start-Sleep -Seconds 1
    }
    Write-LauncherLog "Database port did not become ready in time" 'ERROR'
    return $false
}

# Main logic
$dbReady = $false

# Check Docker first (preferred for this project)
$dockerRunning = Check-DockerPostgres -ContainerName $dbConfig.dockerContainerName
if ($dockerRunning) {
    Write-LauncherLog "PostgreSQL Docker container is running" 'SUCCESS'
    $dbReady = $true
} elseif ($AutoStart -or (Read-Host "PostgreSQL Docker container is not running. Start it? (y/n)") -eq 'y') {
    if (Start-DockerPostgres -ContainerName $dbConfig.dockerContainerName) {
        if (Wait-ForDatabaseReady -DbHost $parsed.Host -Port $parsed.Port -TimeoutSeconds 60) {
            $dbReady = $true
        }
    }
} else {
    Write-LauncherLog "Docker container not running and user declined to start" 'WARN'
    
    # Fallback to Windows service
    $svcRunning = Check-WindowsServicePostgres -ServiceNames $dbConfig.windowsServiceNames
    if ($svcRunning) {
        $dbReady = $true
    } elseif ($AutoStart -or (Read-Host "No PostgreSQL Windows service running. Start one? (y/n)") -eq 'y') {
        if (Start-WindowsServicePostgres -ServiceNames $dbConfig.windowsServiceNames) {
            if (Wait-ForDatabaseReady -DbHost $parsed.Host -Port $parsed.Port -TimeoutSeconds 30) {
                $dbReady = $true
            }
        }
    }
}

if (-not $dbReady) {
    Write-LauncherLog "No PostgreSQL instance is running and accessible" 'ERROR'
    exit 1
}

# Test actual database connection
if (-not (Test-DatabaseConnection -DbHost $parsed.Host -Port $parsed.Port -Database $parsed.Database -User $parsed.User -Password $parsed.Password)) {
    Write-LauncherLog "Database connection test failed" 'ERROR'
    exit 1
}

# Verify database exists and has expected schema (optional)
Write-LauncherLog "Database check completed successfully" 'SUCCESS'
Write-LauncherLog "=== Database Check Complete ===" 'INFO'
exit 0