# Environment Check for GSEC SOC Incident Response Platform
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " [GSEC SOC] Checking Local Development Environment " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Check Go
$goCmd = Get-Command go -ErrorAction SilentlyContinue
if ($goCmd) {
    $goVer = go version
    Write-Host "[+] Go detected: $goVer" -ForegroundColor Green
} else {
    Write-Host "[!] CRITICAL: Go compiler not found in PATH." -ForegroundColor Red
    Write-Host "    HUMAN ACTION REQUIRED: Install Go 1.22+ from https://go.dev/dl/" -ForegroundColor Yellow
}

# 2. Check CGO / GCC (Required for DuckDB)
$gccCmd = Get-Command gcc -ErrorAction SilentlyContinue
if ($gccCmd) {
    $gccVer = gcc --version | Select-Object -First 1
    Write-Host "[+] GCC (CGO) detected: $gccVer" -ForegroundColor Green
} else {
    Write-Host "[!] WARNING: GCC not found in PATH." -ForegroundColor Yellow
    Write-Host "    DuckDB CGO compilation requires a C compiler (MinGW-w64 or TDM-GCC on Windows)." -ForegroundColor Yellow
    Write-Host "    Alternative: Run api-engine inside Docker or use SQLite fallback if testing." -ForegroundColor Yellow
}

# 3. Check Node.js
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if ($nodeCmd) {
    $nodeVer = node --version
    Write-Host "[+] Node.js detected: $nodeVer" -ForegroundColor Green
} else {
    Write-Host "[!] CRITICAL: Node.js not found in PATH." -ForegroundColor Red
    Write-Host "    HUMAN ACTION REQUIRED: Install Node.js 18+ from https://nodejs.org/" -ForegroundColor Yellow
}

# 4. Check Docker
$dockerCmd = Get-Command docker -ErrorAction SilentlyContinue
if ($dockerCmd) {
    $dockerVer = docker --version
    Write-Host "[+] Docker detected: $dockerVer" -ForegroundColor Green
} else {
    Write-Host "[-] Docker not found (Optional for local execution, required for final container deployment)." -ForegroundColor Gray
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " Verification Completed." -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
