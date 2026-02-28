@echo off
title PREE AI Startup
color 0A

echo ========================================
echo    PREE AI - Starting Services
echo ========================================
echo.

REM Check if Ollama is installed
where ollama >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Ollama is not installed!
    echo.
    echo Please install Ollama from: https://ollama.ai/download
    echo.
    pause
    exit /b 1
)

REM Check if Ollama is already running
curl -s http://localhost:11434 >nul 2>&1
if %errorlevel% neq 0 (
    echo [1/3] Starting Ollama server...
    start "Ollama Server" cmd /k "echo Ollama Server Running... && echo Do not close this window! && echo. && ollama serve"
    
    REM Wait for Ollama to start
    echo Waiting for Ollama to start...
    timeout /t 5 /nobreak >nul
    
    REM Verify Ollama started
    curl -s http://localhost:11434 >nul 2>&1
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to start Ollama
        pause
        exit /b 1
    )
    echo [OK] Ollama started successfully
) else (
    echo [1/3] Ollama is already running
)

echo.
echo [2/3] Checking Python environment...

REM Check if Python is installed
where python >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python is not installed!
    echo.
    echo Please install Python from: https://www.python.org/downloads/
    echo.
    pause
    exit /b 1
)

echo [OK] Python found
echo.

echo [3/3] Starting Flask server...
echo.
echo ========================================
echo    Flask Server Starting...
echo    URL: http://localhost:5000
echo ========================================
echo.

REM Start Flask
python app.py

REM If Flask exits, pause to show any errors
echo.
echo Flask server stopped.
pause
