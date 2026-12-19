Import-Module "D:\project\oxy\scripts\OxyLauncherLib.psm1" -Force
$venvPython = "D:\project\oxy\services\api\.venv\Scripts\python.exe"
$result = & $venvPython -c "import sqlalchemy" 2>&1
Write-Host "Exit code: $LASTEXITCODE"
Write-Host "Output: $result"