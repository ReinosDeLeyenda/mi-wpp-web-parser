@echo off
setlocal
title WPP Sniff Explorer
cd /d "%~dp0"
set "PYTHONUTF8=1"
set "WPP_MODE=private"

python -m pip install --disable-pip-version-check -q -r requirements.txt >nul 2>&1
if errorlevel 1 (
    echo Dependency installation failed:
    python -m pip install --disable-pip-version-check -r requirements.txt
    pause
    exit /b 1
)

start "" /b powershell.exe -NoProfile -NonInteractive -Command ^
  "$url = 'http://127.0.0.1:8000'; for ($i = 0; $i -lt 40; $i++) { try { if (Invoke-RestMethod -Uri ($url + '/api/auth/status') -TimeoutSec 2) { Start-Process $url; break } } catch {}; Start-Sleep -Milliseconds 500 }"

python server_tui.py
if errorlevel 1 pause