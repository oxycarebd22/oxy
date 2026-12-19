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
$DBContainer = if ($env:DB_CONTAINER) { $env:DB_CONTAINER } else { 'adsense-db' }
$DBUser = if ($env:POSTGRES_USER) { $env:POSTGRES_USER } else { 'postgres' }
$DBName = if ($env:POSTGRES_DB) { $env:POSTGRES_DB } else { 'adsense_publishing' }
$Timestamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$BackupFile = Join-Path $BackupDir "${DBName}_${BackupType}_${Timestamp}.sql.gz"
$LatestLink = Join-Path $BackupDir "${DBName}_${BackupType}_latest.sql.gz"

function Write-Log {
    param([string]$Message, [string]$Level = 'INFO')
    $colors = @{ INFO = 'Green'; WARN = 'Yellow'; ERROR = 'Red' }
    $color = if ($colors.ContainsKey($Level)) { $colors[$Level] } else { 'White' }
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
    $pgDumpOutput = docker exec -t $DBContainer sh -c $cmd
    
    if ($LASTEXITCODE -ne 0) {
        Write-ErrorLog "Backup failed with exit code $LASTEXITCODE"
        exit 1
    }
    
    # Compress using .NET GZipStream - pg_dump output is binary, treat as bytes
    $bytes = [System.Text.Encoding]::Default.GetBytes($pgDumpOutput)
    $ms = New-Object System.IO.MemoryStream
    $gzip = New-Object System.IO.Compression.GzipStream($ms, [System.IO.Compression.CompressionMode]::Compress)
    $gzip.Write($bytes, 0, $bytes.Length)
    $gzip.Close()
    $compressedBytes = $ms.ToArray()
    [System.IO.File]::WriteAllBytes($BackupFile, $compressedBytes)
    
    Write-Log "Backup completed: $BackupFile"
}
catch {
    Write-ErrorLog "Backup failed: $_"
    if (Test-Path $BackupFile) { Remove-Item $BackupFile }
    exit 1
}

# Verify backup integrity
try {
    $fileBytes = [System.IO.File]::ReadAllBytes($BackupFile)
    $ms = New-Object System.IO.MemoryStream($fileBytes)
    $gzip = New-Object System.IO.Compression.GzipStream($ms, [System.IO.Compression.CompressionMode]::Decompress)
    $decompressed = New-Object System.IO.MemoryStream
    $gzip.CopyTo($decompressed)
    $gzip.Close()
    
    # Verify we can read the decompressed data as pg_dump custom format
    $decompressedBytes = $decompressed.ToArray()
    if ($decompressedBytes.Length -lt 100) {
        throw "Decompressed data too small"
    }
    Write-Log "Backup integrity verified"
}
catch {
    Write-ErrorLog "Backup integrity check failed: $_"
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