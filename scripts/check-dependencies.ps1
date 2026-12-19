<# 
.SYNOPSIS
    Validates all required dependencies for OXY development environment.

.DESCRIPTION
    Checks for Windows version, PowerShell, Python, Node.js, npm, Docker, and virtual environment.
    Reports missing dependencies and provides installation guidance.
#>

param(
    [switch]$AutoFix
)

# Import shared library
Import-Module (Join-Path $PSScriptRoot "OxyLauncherLib.psm1") -Force
Initialize-Logging

Write-LauncherLog "=== Dependency Check Started ===" 'INFO'

$projectRoot = Get-ProjectRoot
$allChecksPassed = $true
$warnings = @()

function Check-Requirement {
    param(
        [string]$Name,
        [scriptblock]$CheckScript,
        [string]$SuccessMessage,
        [string]$FailureMessage,
        [string]$InstallHint = ""
    )
    
    Write-LauncherLog "Checking $Name..." 'INFO'
    try {
        $result = & $CheckScript
        if ($result) {
            Write-LauncherLog "  OK: $SuccessMessage" 'SUCCESS'
            return $true
        } else {
            Write-LauncherLog "  FAIL: $FailureMessage" 'ERROR'
            if ($InstallHint) {
                Write-LauncherLog "  Hint: $InstallHint" 'WARN'
                $warnings += "${Name}: $InstallHint"
            }
            return $false
        }
    } catch {
        Write-LauncherLog "  ERROR: $_" 'ERROR'
        return $false
    }
}

# Check Windows version
$winCheck = Check-Requirement "Windows Version" {
    $os = [System.Environment]::OSVersion.Version
    $os.Major -ge 10 -and ($os.Major -gt 10 -or $os.Build -ge 22000) # Windows 11 (build 22000+)
} "Windows 11 or later detected" "Windows 11 or later required" "This launcher is designed for Windows 11+"
$allChecksPassed = $allChecksPassed -and $winCheck

# Check PowerShell
$psVersion = $PSVersionTable.PSVersion
$psCheck = Check-Requirement "PowerShell" {
    $psVersion.Major -ge 5
} "PowerShell $($psVersion.Major).$($psVersion.Minor) detected" "PowerShell 5.1+ required" "Update Windows PowerShell or install PowerShell 7+"
$allChecksPassed = $allChecksPassed -and $psCheck

# Check Python (system)
$pySystemCheck = Check-Requirement "Python (System)" {
    Test-Command "python"
} "Python found in PATH" "Python not found in system PATH" "Install Python from https://python.org or Microsoft Store"
if (-not $pySystemCheck) { $allChecksPassed = $false }

# Check Python (venv)
$venvPath = Join-Path $projectRoot (Get-Config "backend.venvDirectory")
$pyVenvCheck = Check-Requirement "Python (Virtual Environment)" {
    Test-Path (Join-Path $venvPath "Scripts\python.exe")
} "Virtual environment found at $venvPath" "Virtual environment not found" "Run: python -m venv $venvPath"
if (-not $pyVenvCheck) { $allChecksPassed = $false }

# Check Node.js
$nodeCheck = Check-Requirement "Node.js" {
    Test-Command "node"
} "Node.js found in PATH" "Node.js not found in PATH" "Install Node.js from https://nodejs.org (LTS recommended)"
$allChecksPassed = $allChecksPassed -and $nodeCheck

# Check npm
$npmCheck = Check-Requirement "npm" {
    Test-Command "npm"
} "npm found in PATH" "npm not found in PATH" "Reinstall Node.js (includes npm) or fix PATH"
$allChecksPassed = $allChecksPassed -and $npmCheck

# Check Docker
$dockerCheck = Check-Requirement "Docker" {
    Test-Command "docker"
} "Docker found in PATH" "Docker not found in PATH" "Install Docker Desktop from https://docker.com"
if (-not $dockerCheck) { 
    $warnings += "Docker: PostgreSQL will need to run as Windows service or external instance"
}

# Check Python version in venv
if ($pyVenvCheck) {
    $venvPython = Join-Path $venvPath "Scripts\python.exe"
    $pyVersion = & $venvPython --version 2>&1
    Check-Requirement "Python Version (venv)" {
        $pyVersion -match "Python 3\.(1[0-9]|[2-9][0-9])\."
    } "Python version: $pyVersion" "Python 3.10+ required in venv" "Recreate venv with Python 3.10+"
}

# Check Node.js version
if ($nodeCheck) {
    $nodeVersion = node --version 2>&1
    Check-Requirement "Node.js Version" {
        $nodeVersion -match '^v(1[8-9]|[2-9][0-9])\.'
    } "Node.js version: $nodeVersion" "Node.js 18+ required" "Upgrade Node.js to LTS version"
}

# Check npm version
if ($npmCheck) {
    $npmVersion = npm --version 2>&1
    Check-Requirement "npm Version" {
        $npmVersion -match '^(9|[1-9][0-9]+)\.'
    } "npm version: $npmVersion" "npm 9+ recommended" "Run: npm install -g npm@latest"
}

# Check project structure
$backendDir = Join-Path $projectRoot (Get-Config "backend.directory")
$frontendDir = Join-Path $projectRoot (Get-Config "frontend.directory")

Check-Requirement "Backend Directory" {
    Test-Path $backendDir
} "Backend directory exists: $backendDir" "Backend directory not found" "Check launcher.config.json backend.directory"

Check-Requirement "Frontend Directory" {
    Test-Path $frontendDir
} "Frontend directory exists: $frontendDir" "Frontend directory not found" "Check launcher.config.json frontend.directory"

# Check requirements.txt
$reqFile = Join-Path $projectRoot (Get-Config "backend.requirementsFile")
Check-Requirement "Python Requirements File" {
    Test-Path $reqFile
} "Requirements file found" "Requirements file not found" "Check launcher.config.json backend.requirementsFile"

# Check package.json
$pkgFile = Join-Path $projectRoot (Get-Config "frontend.packageJson")
Check-Requirement "Frontend Package.json" {
    Test-Path $pkgFile
} "Package.json found" "Package.json not found" "Check launcher.config.json frontend.packageJson"

# Check .env files
$backendEnv = Join-Path $projectRoot (Get-Config "backend.envFile")
$frontendEnv = Join-Path $projectRoot (Get-Config "frontend.envFile")

Check-Requirement "Backend .env File" {
    Test-Path $backendEnv
} "Backend .env exists" "Backend .env not found" "Copy .env.example to .env and configure"

Check-Requirement "Frontend .env.local File" {
    Test-Path $frontendEnv
} "Frontend .env.local exists" "Frontend .env.local not found" "Copy .env.example to .env.local and configure"

# Check virtual environment dependencies
if ($pyVenvCheck) {
    Write-LauncherLog "Checking Python dependencies..." 'INFO'
    $venvPython = Join-Path $venvPath "Scripts\python.exe"
    $reqContent = Get-Content $reqFile -Raw
    $requirements = $reqContent -split "`r?`n" | Where-Object { $_ -and -not $_.StartsWith('#') }
    
    $missingDeps = @()
    foreach ($req in $requirements) {
        $pkg = $req -replace '([<>=!~]=.+|\[.+\])', ''
        $pkg = $pkg.Trim()
        if (-not $pkg) { continue }
        
        & $venvPython -c "import $pkg" 2>$null
        if ($LASTEXITCODE -ne 0) {
            $missingDeps += $pkg
        }
    }
    
    if ($missingDeps.Count -eq 0) {
        Write-LauncherLog "  All Python dependencies satisfied" 'SUCCESS'
    } else {
        Write-LauncherLog "  Missing/broken Python packages: $($missingDeps -join ', ')" 'WARN'
        $warnings += "Python dependencies: Some packages have import errors (DLL load failures). Consider recreating venv."
        if ($AutoFix) {
            Write-LauncherLog "  Auto-installing missing dependencies..." 'INFO'
            & $venvPython -m pip install -r $reqFile 2>&1 | ForEach-Object { Write-LauncherLog "  $_" 'DEBUG' }
        }
    }
}

# Check frontend dependencies
if (Test-Path (Join-Path $frontendDir "node_modules")) {
    Write-LauncherLog "Frontend node_modules exists" 'SUCCESS'
    
    # Check package-lock.json
    if (Test-Path (Join-Path $frontendDir "package-lock.json")) {
        Write-LauncherLog "package-lock.json found - using npm ci for reproducible installs" 'INFO'
    } else {
        Write-LauncherLog "package-lock.json missing - consider committing it" 'WARN'
    }
} else {
    Write-LauncherLog "Frontend node_modules missing" 'WARN'
    $warnings += "Frontend dependencies: Run 'npm ci' in $frontendDir"
    if ($AutoFix) {
        Write-LauncherLog "Auto-installing frontend dependencies..." 'INFO'
        Push-Location $frontendDir
        npm ci 2>&1 | ForEach-Object { Write-LauncherLog "  $_" 'DEBUG' }
        Pop-Location
    }
}

# Summary
Write-LauncherLog "=== Dependency Check Complete ===" 'INFO'
if ($allChecksPassed) {
    Write-LauncherLog "All critical checks passed!" 'SUCCESS'
} else {
    Write-LauncherLog "Some critical checks failed. See errors above." 'ERROR'
}

if ($warnings.Count -gt 0) {
    Write-LauncherLog "Warnings:" 'WARN'
    foreach ($w in $warnings) {
        Write-LauncherLog "  - $w" 'WARN'
    }
}

if ($allChecksPassed) { exit 0 } else { exit 1 }