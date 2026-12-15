# ===============================================================================
# GSEC SOC PLATFORM — 1-CLICK POWERSHELL LAUNCHER
# ===============================================================================

Write-Host "===============================================================================" -ForegroundColor Cyan
Write-Host "           GSEC SOC INCIDENT RESPONSE PLATFORM (MALACKATHON UMA)               " -ForegroundColor Yellow
Write-Host "===============================================================================" -ForegroundColor Cyan
Write-Host ""

$baseDir = Split-Path -Parent $MyInvocation.MyCommand.Path

# 1. Determinar comando para el backend Go
$goExe = if (Test-Path "C:\Program Files\Go\bin\go.exe") { "& 'C:\Program Files\Go\bin\go.exe'" } else { "go" }
$genCmd = if (-not (Test-Path "$baseDir\api-engine\data\day_15.json")) { "$goExe run ./cmd/generator; " } else { "" }
$backendCmd = if (Test-Path "$baseDir\api-engine\api-engine.exe") {
    ".\api-engine.exe"
} else {
    "$goExe run ./cmd/server"
}

# Iniciar Backend Go en una ventana separada
Write-Host "[1/2] Iniciando Backend Go Fiber (Motor DuckDB OLAP Anillo 0)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$baseDir\api-engine'; Write-Host 'Arrancando Servidor Go...' -ForegroundColor Cyan; $genCmd$backendCmd"

Start-Sleep -Seconds 2

# 2. Iniciar Frontend React en una ventana separada
Write-Host "[2/2] Iniciando Frontend Táctico React (Vite :5173)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$baseDir\tactical-ui'; Write-Host '⚡ Arrancando Vite Dev Server...' -ForegroundColor Cyan; npm run dev"

Write-Host ""
Write-Host "===============================================================================" -ForegroundColor Cyan
Write-Host "  Plataforma en ejecución:" -ForegroundColor White
Write-Host "  - Backend Go OLAP:   http://localhost:8080" -ForegroundColor Yellow
Write-Host "  - Frontend React UI: http://localhost:5173" -ForegroundColor Yellow
Write-Host "===============================================================================" -ForegroundColor Cyan
Write-Host "Abriendo navegador..." -ForegroundColor Gray

Start-Sleep -Seconds 3
Start-Process "http://localhost:5173"
