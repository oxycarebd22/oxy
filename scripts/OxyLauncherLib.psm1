<# 
.SYNOPSIS
    Shared library functions for OXY Launcher PowerShell scripts.

.DESCRIPTION
    Provides common functionality for logging, configuration loading, process management,
    and health checks used by all launcher scripts.
#>

# Prevent multiple imports
if (Get-Module -Name 'OxyLauncherLib' -ListAvailable) {
    return
}

# Load configuration
$script:ConfigPath = Join-Path $PSScriptRoot "..\launcher.config.json"
$script:Config = Get-Content $script:ConfigPath -Raw | ConvertFrom-Json

# Logging setup
$script:LogDir = Join-Path $PSScriptRoot "..\logs"
$script:LauncherLog = Join-Path $script:LogDir "launcher.log"
$script:BackendLog = Join-Path $script:LogDir "backend.log"
$script:FrontendLog = Join-Path $script:LogDir "frontend.log"
$script:PidFile = Join-Path $script:LogDir "launcher-pids.json"

function Initialize-Logging {
    if (-not (Test-Path $script:LogDir)) {
        New-Item -ItemType Directory -Force -Path $script:LogDir | Out-Null
    }
    if (-not (Test-Path $script:LauncherLog)) {
        New-Item -ItemType File -Force -Path $script:LauncherLog | Out-Null
    }
}

function Write-Log {
    param(
        [Parameter(Mandatory=$true)]
        [string]$Message,
        
        [ValidateSet('INFO', 'WARN', 'ERROR', 'DEBUG', 'SUCCESS')]
        [string]$Level = 'INFO',
        
        [string]$LogFile = $script:LauncherLog
    )
    
    if (-not $Message -or $Message.Trim() -eq '') { return }
    
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss.fff"
    $entry = "[$timestamp] [$Level] $Message"
    
    # Write to console with colors
    switch ($Level) {
        'ERROR' { Write-Host $entry -ForegroundColor Red }
        'WARN'  { Write-Host $entry -ForegroundColor Yellow }
        'SUCCESS' { Write-Host $entry -ForegroundColor Green }
        'DEBUG' { Write-Host $entry -ForegroundColor Gray }
        default { Write-Host $entry -ForegroundColor Cyan }
    }
    
    # Write to log file
    Add-Content -Path $LogFile -Value $entry -Encoding UTF8
}

function Write-LauncherLog {
    param([string]$Message, [string]$Level = 'INFO')
    Write-Log -Message $Message -Level $Level -LogFile $script:LauncherLog
}

function Write-BackendLog {
    param([string]$Message, [string]$Level = 'INFO')
    Write-Log -Message $Message -Level $Level -LogFile $script:BackendLog
}

function Write-FrontendLog {
    param([string]$Message, [string]$Level = 'INFO')
    Write-Log -Message $Message -Level $Level -LogFile $script:FrontendLog
}

function Get-Config {
    param([string]$Path)
    $keys = $Path.Split('.')
    $value = $script:Config
    foreach ($key in $keys) {
        if ($null -eq $value) { return $null }
        $value = $value.$key
    }
    return $value
}

function Resolve-ProjectRoot {
    param(
        [string]$StartPath = $PSScriptRoot
    )
    $current = Split-Path $StartPath -Parent
    while ($current) {
        if (Test-Path (Join-Path $current "launcher.config.json")) {
            return $current
        }
        $parent = Split-Path $current -Parent
        if ($parent -eq $current) { break }
        $current = $parent
    }
    throw "Could not find project root (launcher.config.json not found)"
}

function Get-ProjectRoot {
    if ($script:ProjectRoot) { return $script:ProjectRoot }
    $script:ProjectRoot = Resolve-ProjectRoot
    return $script:ProjectRoot
}

function Test-Command {
    param([string]$Command)
    try {
        $result = Get-Command $Command -ErrorAction Stop
        return $true
    } catch {
        return $false
    }
}

function Get-CommandVersion {
    param(
        [string]$Command,
        [string]$VersionArg = '--version'
    )
    try {
        $output = & $Command $VersionArg 2>&1
        return $output.Trim()
    } catch {
        return $null
    }
}

function Load-PidFile {
    if (Test-Path $script:PidFile) {
        try {
            $content = Get-Content $script:PidFile -Raw -ErrorAction Stop
            $obj = $content | ConvertFrom-Json -ErrorAction Stop
            # Convert PSCustomObject to Hashtable for ContainsKey support
            $hash = @{}
            if ($obj) {
                foreach ($prop in $obj.PSObject.Properties) {
                    $hash[$prop.Name] = $prop.Value
                }
            }
            return $hash
        } catch {
            Write-LauncherLog "Failed to load PID file: $_" 'WARN'
            return @{}
        }
    }
    return @{}
}

function Save-PidFile {
    param([Hashtable]$Pids)
    try {
        $json = $Pids | ConvertTo-Json -Depth 5
        Set-Content -Path $script:PidFile -Value $json -Encoding UTF8 -Force
    } catch {
        Write-LauncherLog "Failed to save PID file: $_" 'ERROR'
    }
}

function Register-Process {
    param(
        [string]$ServiceName,
        [int]$ProcessId,
        [string]$CommandLine
    )
    $pids = Load-PidFile
    $pids[$ServiceName] = @{
        ProcessId = $ProcessId
        CommandLine = $CommandLine
        StartTime = (Get-Date).ToString("o")
        OwnerPID = $PID
    }
    Save-PidFile $pids
    Write-LauncherLog "Registered $ServiceName with PID $ProcessId" 'DEBUG'
}

function Unregister-Process {
    param([string]$ServiceName)
    $pids = Load-PidFile
    if ($pids.ContainsKey($ServiceName)) {
        $pids.Remove($ServiceName)
        Save-PidFile $pids
        Write-LauncherLog "Unregistered $ServiceName" 'DEBUG'
    }
}

function Get-ProcessInfo {
    param([string]$ServiceName)
    $pids = Load-PidFile
    if ($pids.ContainsKey($ServiceName)) {
        return $pids[$ServiceName]
    }
    return $null
}

function Is-ProcessAlive {
    param([int]$ProcessId)
    try {
        $proc = Get-Process -Id $ProcessId -ErrorAction Stop
        return $true
    } catch {
        return $false
    }
}

function Stop-TrackedProcess {
    param(
        [string]$ServiceName,
        [int]$TimeoutSeconds = 10
    )
    $info = Get-ProcessInfo $ServiceName
    if (-not $info) {
        Write-LauncherLog "No tracked process for $ServiceName" 'WARN'
        return $false
    }
    
    if (-not (Is-ProcessAlive $info.ProcessId)) {
        Write-LauncherLog "$ServiceName (PID $($info.ProcessId)) is not running" 'WARN'
        Unregister-Process $ServiceName
        return $true
    }
    
    Write-LauncherLog "Stopping $ServiceName (PID $($info.ProcessId))..." 'INFO'
    try {
        Stop-Process -Id $info.ProcessId -Force -ErrorAction Stop
        $waited = 0
        while ($waited -lt $TimeoutSeconds -and (Is-ProcessAlive $info.ProcessId)) {
            Start-Sleep -Seconds 1
            $waited++
        }
        if (Is-ProcessAlive $info.ProcessId) {
            Write-LauncherLog "$ServiceName did not stop gracefully after $TimeoutSeconds seconds" 'ERROR'
            return $false
        }
        Write-LauncherLog "$ServiceName stopped successfully" 'SUCCESS'
        Unregister-Process $ServiceName
        return $true
    } catch {
        Write-LauncherLog ("Failed to stop {0}: {1}" -f $ServiceName, $_) 'ERROR'
        return $false
    }
}

function Start-ServiceProcess {
    param(
        [string]$ServiceName,
        [string]$WorkingDirectory,
        [string]$Command,
        [string[]]$Arguments,
        [string]$LogFile,
        [hashtable]$EnvironmentVariables = @{}
    )
    
    Write-LauncherLog "Starting $ServiceName in $WorkingDirectory..." 'INFO'
    Write-LauncherLog "Command: $Command $($Arguments -join ' ')" 'DEBUG'
    
    # Prepare environment
    $envVars = @{}
    foreach ($key in $EnvironmentVariables.Keys) {
        $envVars[$key] = $EnvironmentVariables[$key]
    }
    
    # Start process
    $startInfo = New-Object System.Diagnostics.ProcessStartInfo
    $startInfo.FileName = $Command
    $startInfo.Arguments = ($Arguments -join ' ')
    $startInfo.WorkingDirectory = $WorkingDirectory
    $startInfo.UseShellExecute = $false
    $startInfo.RedirectStandardOutput = $true
    $startInfo.RedirectStandardError = $true
    $startInfo.CreateNoWindow = $true
    foreach ($key in $envVars.Keys) {
        $startInfo.EnvironmentVariables[$key] = $envVars[$key]
    }
    
    $process = New-Object System.Diagnostics.Process
    $process.StartInfo = $startInfo
    
    # Set up async logging
    $outputAction = {
        $line = $Event.SourceEventArgs.Data
        if ($line) {
            Add-Content -Path $LogFile -Value $line -Encoding UTF8
        }
    }
    $errorAction = {
        $line = $Event.SourceEventArgs.Data
        if ($line) {
            Add-Content -Path $LogFile -Value "[ERROR] $line" -Encoding UTF8
        }
    }
    
    Register-ObjectEvent -InputObject $process -EventName OutputDataReceived -Action $outputAction | Out-Null
    Register-ObjectEvent -InputObject $process -EventName ErrorDataReceived -Action $errorAction | Out-Null
    
    $started = $process.Start()
    if (-not $started) {
        Write-LauncherLog "Failed to start $ServiceName process" 'ERROR'
        return $null
    }
    
    $process.BeginOutputReadLine()
    $process.BeginErrorReadLine()
    
    Register-Process -ServiceName $ServiceName -ProcessId $process.Id -CommandLine "$Command $($Arguments -join ' ')"
    
    Write-LauncherLog "$ServiceName started with PID $($process.Id)" 'SUCCESS'
    return $process
}

function Test-Port {
    param(
        [string]$Host = '127.0.0.1',
        [int]$Port
    )
    try {
        $tcp = New-Object System.Net.Sockets.TcpClient
        $connect = $tcp.BeginConnect($Host, $Port, $null, $null)
        $wait = $connect.AsyncWaitHandle.WaitOne(2000)
        if ($wait -and $tcp.Connected) {
            $tcp.Close()
            return $true
        }
        $tcp.Close()
        return $false
    } catch {
        return $false
    }
}

function Wait-ForHealthEndpoint {
    param(
        [string]$Name,
        [string]$Url,
        [int]$TimeoutSeconds = 60,
        [int]$RetryIntervalSeconds = 2
    )
    
    Write-LauncherLog "Waiting for $Name health check at $Url..." 'INFO'
    $startTime = Get-Date
    $elapsed = 0
    
    while ($elapsed -lt $TimeoutSeconds) {
        try {
            $response = Invoke-WebRequest -Uri $Url -Method GET -TimeoutSec 5 -UseBasicParsing -ErrorAction Stop
            if ($response.StatusCode -eq 200) {
                Write-LauncherLog "$Name health check passed" 'SUCCESS'
                return $true
            }
        } catch {
            # Ignore errors, just retry
        }
        
        Start-Sleep -Seconds $RetryIntervalSeconds
        $elapsed = [math]::Floor(((Get-Date) - $startTime).TotalSeconds)
    }
    
    Write-LauncherLog "$Name health check timed out after $TimeoutSeconds seconds" 'ERROR'
    return $false
}

function Wait-ForPort {
    param(
        [string]$Name,
        [string]$Host,
        [int]$Port,
        [int]$TimeoutSeconds = 30,
        [int]$RetryIntervalSeconds = 1
    )
    
    Write-LauncherLog "Waiting for $Name on ${Host}:$Port..." 'INFO'
    $startTime = Get-Date
    $elapsed = 0
    
    while ($elapsed -lt $TimeoutSeconds) {
        if (Test-Port -Host $Host -Port $Port) {
            Write-LauncherLog "$Name port $Port is ready" 'SUCCESS'
            return $true
        }
        Start-Sleep -Seconds $RetryIntervalSeconds
        $elapsed = [math]::Floor(((Get-Date) - $startTime).TotalSeconds)
    }
    
    Write-LauncherLog "$Name port $Port did not become ready after $TimeoutSeconds seconds" 'ERROR'
    return $false
}

Export-ModuleMember -Function @(
    'Initialize-Logging',
    'Write-LauncherLog', 'Write-BackendLog', 'Write-FrontendLog',
    'Get-Config', 'Get-ProjectRoot',
    'Test-Command', 'Get-CommandVersion',
    'Load-PidFile', 'Save-PidFile',
    'Register-Process', 'Unregister-Process', 'Get-ProcessInfo',
    'Is-ProcessAlive', 'Stop-TrackedProcess', 'Start-ServiceProcess',
    'Test-Port', 'Wait-ForHealthEndpoint', 'Wait-ForPort'
)