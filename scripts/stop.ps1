<# 
.SYNOPSIS
    Stops all OXY launcher-managed processes.

.DESCRIPTION
    Safely terminates only the backend and frontend processes started by this launcher.
    Uses PID tracking to avoid affecting unrelated processes.
#>

param(
    [switch]$Force
)

Import-Module (Join-Path $PSScriptRoot "OxyLauncherLib.psm1") -Force
Initialize-Logging

Write-LauncherLog "=== OXY Shutdown Started ===" 'INFO'

$pids = Load-PidFile

if ($pids.Count -eq 0) {
    Write-LauncherLog "No tracked processes found" 'INFO'
    Write-LauncherLog "=== OXY Shutdown Complete ===" 'INFO'
    exit 0
}

$stoppedCount = 0
$failedCount = 0

foreach ($serviceName in $pids.Keys) {
    $info = $pids[$serviceName]
    Write-LauncherLog "Stopping $serviceName (PID $($info.ProcessId))..." 'INFO'
    
    # Verify this process was started by our launcher
    if ($info.OwnerPID -ne $PID -and -not $Force) {
        Write-LauncherLog "  Process owned by different launcher instance (PID $($info.OwnerPID)), skipping. Use -Force to override." 'WARN'
        continue
    }
    
    if (Stop-TrackedProcess -ServiceName $serviceName -TimeoutSeconds 15) {
        $stoppedCount++
    } else {
        $failedCount++
        if ($Force) {
            Write-LauncherLog "  Force killing $serviceName..." 'WARN'
            try {
                Stop-Process -Id $info.ProcessId -Force -ErrorAction Stop
                Write-LauncherLog "  Force killed" 'INFO'
                Unregister-Process $serviceName
                $stoppedCount++
                $failedCount--
            } catch {
                Write-LauncherLog "  Force kill failed: $_" 'ERROR'
            }
        }
    }
}

Write-LauncherLog "=== OXY Shutdown Complete ===" 'INFO'
Write-LauncherLog "Stopped: $stoppedCount, Failed: $failedCount" 'INFO'

if ($failedCount -gt 0) {
    exit 1
}
exit 0