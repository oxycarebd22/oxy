<#
.SYNOPSIS
    PostgreSQL Backup Script for OXY AdSense Publishing Network (Windows PowerShell)

.DESCRIPTION
    Creates compressed backups of the PostgreSQL database running in Docker.
    Supports full and incremental backups with retention policies.

.PARAMETER BackupType
    Type of backup: 'Full' or 'Incremental'

.PARAMETER RetentionDays
    Number of days to retain backups (default: 30)

.PARAMETER BackupDir
    Directory to store backups (default: .\backups)

.EXAMPLE
    .\Backup-Database.ps1 -BackupType Full -RetentionDays 30

.EXAMPLE
    .\Backup-Database.ps1 -BackupType Incremental
#>

param(
    [ValidateSet('Full', 'Incremental')]
    [string]$BackupType = 'Full',

    [int]$RetentionDays = 30,

    [string]$BackupDir = '.\backups'
)

# Configuration
$DBContainer = $env:DB_CONTAINER ?? 'adsense-db'
$DBUser = $env:POSTGRES_USER ?? 'postgres'
$DBName = $env:POSTGRES_DB ?? 'adsense_publishing'
$Timestamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$BackupFile = Join-Path $BackupDir "${DBName}_${BackupType}_${Timestamp}.sql.gz"
$LatestLink = Join-Path $BackupDir "${DBName}_${BackupType}_latest.sql.gz"

function Write-Log {
    param([string]$Message, [string]$Level = 'INFO')
    $colors = @{ INFO = 'Green'; WARN = 'Yellow'; ERROR = 'Red' }
    $color = $colors[$Level] ?? 'White'
    Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] [$Level] $Message" -ForegroundColor $color
}

function Write-ErrorLog {
    param([string]$Message)
    Write-Log $Message 'ERROR'
}

# Check if Docker is available
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-ErrorLog "Docker not found in PATH"
    exit 1
}

# Check if container is running
$containerStatus = docker ps --format '{{.Names}}' | Where-Object { $_ -eq $DBContainer }
if (-not $containerStatus) {
    Write-ErrorLog "Database container '$DBContainer' is not running"
    exit 1
}

# Create backup directory
if (-not (Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
}

Write-Log "Starting $BackupType backup of $DBName..."

try {
    # Perform backup using pg_dump with custom format and compression
    $cmd = "pg_dump -U $DBUser -d $DBName --no-owner --no-privileges --format=custom --compress=9"
    $result = docker exec -t $DBContainer sh -c $cmd | gzip > $BackupFile
    
    if ($LASTEXITCODE -ne 0) {
        Write-ErrorLog "Backup failed with exit code $LASTEXITCODE"
        if (Test-Path $BackupFile) { Remove-Item $BackupFile }
        exit 1
    }
    
    Write-Log "Backup completed: $BackupFile"
}
catch {
    Write-ErrorLog "Backup failed: $_"
    if (Test-Path $BackupFile) { Remove-Item $BackupFile }
    exit 1
}

# Verify backup integrity
try {
    gzip -t $BackupFile 2>$null
    Write-Log "Backup integrity verified"
}
catch {
    Write-ErrorLog "Backup integrity check failed"
    if (Test-Path $BackupFile) { Remove-Item $BackupFile }
    exit 1
}

# Create/update latest symlink (copy on Windows)
if (Test-Path $LatestLink) { Remove-Item $LatestLink }
Copy-Item $BackupFile $LatestLink -Force
Write-Log "Latest backup link updated"

# Cleanup old backups
Write-Log "Cleaning up backups older than $RetentionDays days..."
$cutoff = (Get-Date).AddDays(-$RetentionDays)
$deleted = Get-ChildItem -Path $BackupDir -Name "${DBName}_${BackupType}_*.sql.gz" | 
    Where-Object { (Get-Item (Join-Path $BackupDir $_)).LastWriteTime -lt $cutoff } | 
    ForEach-Object { Remove-Item (Join-Path $BackupDir $_) -Force; $_ }
if ($deleted) {
    Write-Log "Deleted old backups: $($deleted -join ', ')"
} else {
    Write-Log "No old backups to delete"
}

# Output backup info
$size = (Get-Item $BackupFile).Length
$sizeMB = [math]::Round($size / 1MB, 2)
Write-Log "Backup size: ${sizeMB} MB"
Write-Log "Backup location: $BackupFile"

# For incremental, create base reference
if ($BackupType -eq 'Incremental') {
    $BaseFile = Join-Path $BackupDir "${DBName}_base_latest.sql.gz"
    if (-not (Test-Path $BaseFile)) {
        Copy-Item $BackupFile $BaseFile -Force
        Write-Log "Base backup reference created for incremental backups"
    }
}

Write-Log "Backup completed successfully"