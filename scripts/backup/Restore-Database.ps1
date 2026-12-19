<#
.SYNOPSIS
    PostgreSQL Restore Script for OXY AdSense Publishing Network (Windows PowerShell)

.DESCRIPTION
    Restores a PostgreSQL database from a backup file.

.PARAMETER BackupFile
    Path to the backup file (.sql.gz)

.PARAMETER TargetDatabase
    Name of the target database (default: auto-generated)

.PARAMETER Force
    Skip confirmation prompts

.EXAMPLE
    .\Restore-Database.ps1 -BackupFile .\backups\adsense_publishing_Full_20261219_120000.sql.gz

.EXAMPLE
    .\Restore-Database.ps1 -BackupFile .\backups\adsense_publishing_Full_latest.sql.gz -TargetDatabase my_restored_db -Force
#>

param(
    [Parameter(Mandatory=$true)]
    [string]$BackupFile,

    [string]$TargetDatabase = '',

    [switch]$Force
)

# Configuration
$DBContainer = $env:DB_CONTAINER ?? 'adsense-db'
$DBUser = $env:POSTGRES_USER ?? 'postgres'
$DBName = $env:POSTGRES_DB ?? 'adsense_publishing'

function Write-Log {
    param([string]$Message, [string]$Level = 'INFO')
    $colors = @{ INFO = 'Green'; WARN = 'Yellow'; ERROR = 'Red' }
    $color = $colors[$Level] ?? 'White'
    Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] [$Level] $Message" -ForegroundColor $color
}

# Validate backup file
$BackupFile = Resolve-Path $BackupFile -ErrorAction Stop
if (-not (Test-Path $BackupFile)) {
    Write-Log "Backup file not found: $BackupFile" 'ERROR'
    exit 1
}

# Determine target database name
if (-not $TargetDatabase) {
    $TargetDatabase = "${DBName}_restored_$(Get-Date -Format 'yyyyMMdd_HHmmss')"
}

Write-Log "Restoring from: $BackupFile"
Write-Log "Target database: $TargetDatabase"

# Check if Docker is available
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Log "Docker not found in PATH" 'ERROR'
    exit 1
}

# Check if container is running
$containerStatus = docker ps --format '{{.Names}}' | Where-Object { $_ -eq $DBContainer }
if (-not $containerStatus) {
    Write-Log "Database container '$DBContainer' is not running" 'ERROR'
    exit 1
}

# Check if target database exists
$dbExists = docker exec -t $DBContainer psql -U $DBUser -d postgres -tc "SELECT 1 FROM pg_database WHERE datname = '$TargetDatabase'" 2>$null | Where-Object { $_ -match '1' }
if ($dbExists) {
    Write-Log "Database '$TargetDatabase' already exists" 'WARN'
    if (-not $Force) {
        $confirm = Read-Host "Drop and recreate? (y/N)"
        if ($confirm -notmatch '^[Yy]$') {
            Write-Log "Restore cancelled"
            exit 0
        }
    }
    Write-Log "Dropping existing database..."
    docker exec -t $DBContainer psql -U $DBUser -d postgres -c "DROP DATABASE `"$TargetDatabase`" WITH (FORCE)"
}

# Create target database
Write-Log "Creating target database..."
docker exec -t $DBContainer psql -U $DBUser -d postgres -c "CREATE DATABASE `"$TargetDatabase`""

# Restore backup
Write-Log "Restoring backup (this may take a while)..."
try {
    $cmd = "gunzip -c `"$BackupFile`" | pg_restore -U $DBUser -d $TargetDatabase --no-owner --no-privileges"
    docker exec -i $DBContainer sh -c $cmd
    
    if ($LASTEXITCODE -ne 0) {
        Write-Log "Restore failed with exit code $LASTEXITCODE" 'ERROR'
        # Cleanup on failure
        docker exec -t $DBContainer psql -U $DBUser -d postgres -c "DROP DATABASE IF EXISTS `"$TargetDatabase`" WITH (FORCE)" 2>$null
        exit 1
    }
}
catch {
    Write-Log "Restore failed: $_" 'ERROR'
    docker exec -t $DBContainer psql -U $DBUser -d postgres -c "DROP DATABASE IF EXISTS `"$TargetDatabase`" WITH (FORCE)" 2>$null
    exit 1
}

# Verify restore
$tableCount = docker exec -t $DBContainer psql -U $DBUser -d $TargetDatabase -tc "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'" 2>$null | Where-Object { $_ -match '\d+' } | ForEach-Object { $_.Trim() }
Write-Log "Restored $tableCount tables"

Write-Log "========================================="
Write-Log "Restore Complete"
Write-Log "Database: $TargetDatabase"
Write-Log "Source: $BackupFile"
Write-Log "========================================="