@echo off
title WPP Sniff Explorer
cd /d "%~dp0"

echo Comprobando dependencias de Python...
python -m pip show fastapi >nul 2>&1
if errorlevel 1 (
    echo Instalando dependencias desde requirements.txt...
    python -m pip install -r requirements.txt
)

echo Iniciando navegador y servidor web...
start "" "http://127.0.0.1:8000"
python -m uvicorn app:app --host 127.0.0.1 --port 8000 --timeout-graceful-shutdown 1 --no-access-log --log-config log_config.json
