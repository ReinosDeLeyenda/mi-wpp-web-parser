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

for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i "IPv4"') do (
    for /f "tokens=1" %%b in ("%%a") do set "LAN_IP=%%b"
)

echo Starting the server at http://127.0.0.1:8000 (WPP_MODE=private)
if defined LAN_IP echo LAN access available at http://%LAN_IP%:8000
start "" /b powershell.exe -NoProfile -NonInteractive -Command ^
  "$url = 'http://127.0.0.1:8000'; for ($i = 0; $i -lt 40; $i++) { try { if (Invoke-RestMethod -Uri ($url + '/api/auth/status') -TimeoutSec 2) { Start-Process $url; break } } catch {}; Start-Sleep -Milliseconds 500 }"
python -m uvicorn app:app --host 0.0.0.0 --port 8000 --workers 1 --proxy-headers --no-access-log --log-config log_config.json
if errorlevel 1 pause
