@echo off
echo Stopping frontend server (port 4200)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":4200" ^| findstr "LISTENING"') do (
    echo Killing process %%a
    taskkill /PID %%a /F >nul 2>&1
)
echo Frontend stopped.
pause
