@echo off
cd /d "%~dp0frontend"
npx ng serve --proxy-config proxy.conf.json
pause
