@echo off
cls
echo ========================================
echo    PREE AI Backend Startup
echo ========================================
echo.
echo Current directory: %CD%
echo.

REM Check Python
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found!
    echo Install Python from https://python.org
    pause
    exit /b 1
)

echo [OK] Python found: 
python --version
echo.

REM Check where we are and navigate to backend
if exist "backend\app.py" (
    echo [INFO] Found backend\app.py - navigating to backend folder
    cd backend
    goto :start_server
)

if exist "app.py" (
    echo [INFO] Found app.py - already in backend folder
    goto :start_server
)

REM Not in the right place
echo [ERROR] Cannot find app.py!
echo.
echo You are currently in: %CD%
echo.
echo Please do ONE of these:
echo.
echo Option 1: Navigate to your project root folder, then run this script
echo   Example: cd C:\Users\YourName\Documents\PREE-AI
echo            RUN_THIS_TO_START_BACKEND.bat
echo.
echo Option 2: Navigate to the backend folder, then run this script  
echo   Example: cd C:\Users\YourName\Documents\PREE-AI\backend
echo            ..\RUN_THIS_TO_START_BACKEND.bat
echo.
pause
exit /b 1

:start_server
echo ========================================
echo Setting up backend...
echo ========================================
echo.

REM Create venv if needed
if not exist "venv" (
    echo [1/4] Creating virtual environment...
    python -m venv venv
    if errorlevel 1 (
        echo [ERROR] Failed to create venv
        pause
        exit /b 1
    )
    echo [OK] Virtual environment created
) else (
    echo [1/4] Virtual environment exists
)
echo.

REM Activate venv
echo [2/4] Activating virtual environment...
call venv\Scripts\activate.bat
if errorlevel 1 (
    echo [ERROR] Failed to activate venv
    pause
    exit /b 1
)
echo [OK] Virtual environment activated
echo.

REM Install dependencies
echo [3/4] Checking dependencies...
pip show flask >nul 2>&1
if errorlevel 1 (
    echo Installing dependencies (this may take 2-5 minutes)...
    pip install -r requirements.txt
    if errorlevel 1 (
        echo [ERROR] Failed to install dependencies
        pause
        exit /b 1
    )
    echo [OK] Dependencies installed
) else (
    echo [OK] Dependencies already installed
)
echo.

REM Seed database
echo [4/4] Checking database...
if not exist "instance\eduguard.db" (
    echo Creating database with demo data...
    python seed.py
    if errorlevel 1 (
        echo [ERROR] Failed to seed database
        pause
        exit /b 1
    )
    echo [OK] Database created with 30 demo students
) else (
    echo [OK] Database exists
)
echo.

REM Check Ollama (optional)
echo [OPTIONAL] Checking Ollama for AI features...
curl -s http://localhost:11434/api/tags >nul 2>&1
if errorlevel 1 (
    echo [WARNING] Ollama not running - AI chat disabled
    echo To enable: Install from https://ollama.ai and run: ollama pull llama3
) else (
    echo [OK] Ollama running - AI features enabled
)
echo.

echo ========================================
echo    Starting Flask Server
echo ========================================
echo.
echo Server URL: http://127.0.0.1:5000
echo.
echo KEEP THIS WINDOW OPEN!
echo Closing it will stop the server.
echo.
echo Press Ctrl+C to stop
echo ========================================
echo.

python app.py

echo.
echo Server stopped.
pause
