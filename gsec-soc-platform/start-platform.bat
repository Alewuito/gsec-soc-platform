@echo off
title GSEC SOC Platform Launcher
echo ===============================================================================
echo            GSEC SOC INCIDENT RESPONSE PLATFORM (MALACKATHON UMA)
echo ===============================================================================
echo.
echo [1/2] Iniciando Backend Go Fiber (Motor DuckDB OLAP Anillo 0)...
start "GSEC Backend (Go :8080)" cmd /k "cd /d %~dp0api-engine && go run cmd/server/main.go"

echo [2/2] Iniciando Frontend Tactico React (Vite :5173)...
start "GSEC Frontend (React :5173)" cmd /k "cd /d %~dp0tactical-ui && npm run dev"

echo.
echo ===============================================================================
echo  Plataforma en ejecucion:
echo  - Backend Go OLAP: http://localhost:8080
echo  - Frontend React UI: http://localhost:5173
echo ===============================================================================
echo Abriendo navegador en http://localhost:5173...
timeout /t 3 >nul
start http://localhost:5173
