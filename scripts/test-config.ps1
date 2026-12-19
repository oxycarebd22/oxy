Import-Module "D:\project\oxy\scripts\OxyLauncherLib.psm1" -Force
$result = Get-Config "backend.venvDirectory"
Write-Host "Result: $result"