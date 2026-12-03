@echo off
echo Stopping backend server (port 3000)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000" ^| findstr "LISTENING"') do (
    echo Killing process %%a
    taskkill /PID %%a /F >nul 2>&1
)
echo Backend stopped.
pause
