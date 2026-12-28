@echo off
setlocal
title WPP Sniff Explorer
cd /d "%~dp0"
set "PYTHONUTF8=1"
set "WPP_MODE=local"

echo Checking Python dependencies...
python -m pip install --disable-pip-version-check -r requirements.txt
if errorlevel 1 (
    echo Dependency installation failed. Check the error above.
    pause
    exit /b 1
)

echo Starting the local server at http://127.0.0.1:8000
start "" "http://127.0.0.1:8000"
python -m uvicorn app:app --host 127.0.0.1 --port 8000 --workers 1 --no-proxy-headers --no-access-log --log-config log_config.json
if errorlevel 1 pause
