@echo off
setlocal enabledelayedexpansion
title MindSpring Platform Launcher

:: Add common Python installation paths to PATH
set "PATH=%LOCALAPPDATA%\Programs\Python\Python39;%LOCALAPPDATA%\Programs\Python\Launcher;%PATH%"

echo ======================================================================
echo    Starting MindSpring Cognitive Platform Unified Backend Server
echo ======================================================================
echo.

:: Check if backend server is responding on port 5000 via HTTP
powershell -Command "$r = Try { (Invoke-WebRequest -Uri 'http://localhost:5000/api/server-info' -TimeoutSec 2 -UseBasicParsing).StatusCode } Catch { 0 }; if ($r -eq 200) { exit 0 } else { exit 1 }" >nul 2>&1
if !errorlevel! equ 0 (
    echo [i] Backend server is already active and responding on port 5000.
) else (
    echo [+] Ensuring port 5000 is clean...
    powershell -Command "Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }" >nul 2>&1

    echo [+] Launching Python backend server...
    set "PY_CMD="
    where py >nul 2>&1
    if !errorlevel! equ 0 (
        set "PY_CMD=py"
    ) else (
        if exist "%LOCALAPPDATA%\Programs\Python\Python39\python.exe" (
            set "PY_CMD="%LOCALAPPDATA%\Programs\Python\Python39\python.exe""
        ) else (
            where python >nul 2>&1
            if !errorlevel! equ 0 set "PY_CMD=python"
        )
    )

    if defined PY_CMD (
        start "MindSpring Backend Server (Port 5000)" !PY_CMD! app.py
    ) else (
        echo [X] Error: Neither 'py' nor 'python' was found in PATH.
        echo Please ensure Python is installed.
        pause
        exit /b 1
    )
    ping 127.0.0.1 -n 4 > nul
)

echo [+] Opening MindSpring in your default web browser...
start "" "http://localhost:5000"

echo.
echo ======================================================================
echo  MindSpring is running locally!
echo  - Local Access:         http://localhost:5000
echo  - Note: For shared team & patient sync across laptops, open your
echo          deployed Render website (see DEPLOY.md).
echo.
echo  Keep the 'MindSpring Backend Server' window open while testing.
echo ======================================================================
echo.
pause


