Import-Module "D:\project\oxy\scripts\OxyLauncherLib.psm1" -Force
$projectRoot = Get-ProjectRoot
Write-Host "ProjectRoot: $projectRoot"
$backendEnvPath = Join-Path $projectRoot (Get-Config "backend.envFile")
Write-Host "BackendEnvPath: $backendEnvPath"
$venvDir = Get-Config "backend.venvDirectory"
Write-Host "VenvDir: $venvDir"
$venvPython = Join-Path $projectRoot $venvDir "Scripts\python.exe"
Write-Host "VenvPython: $venvPython"