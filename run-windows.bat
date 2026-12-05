@echo off
setlocal EnableExtensions
title IPL Franchise Manager - Local App

set "PROJECT_DIR=%~dp0"
if not exist "%PROJECT_DIR%prototype\package.json" (
  echo.
  echo ERROR: Project files not found.
  echo Run setup-windows.bat from the project folder first.
  echo.
  pause
  exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo ERROR: Node.js is not installed or is not on PATH.
  echo Run setup-windows.bat first.
  echo.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo.
  echo ERROR: npm is not available on PATH.
  echo Reinstall Node.js LTS, reopen Command Prompt and try again.
  echo.
  pause
  exit /b 1
)

pushd "%PROJECT_DIR%prototype"
if errorlevel 1 (
  echo ERROR: Could not enter the prototype folder.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Dependencies are missing. Installing them now...
  if exist package-lock.json (
    call npm ci
  ) else (
    call npm install
  )
  if errorlevel 1 goto :failed
)

echo.
echo ============================================================
echo   IPL Franchise Manager is starting
echo ============================================================
echo.
echo Vite will open your browser at http://localhost:5173
echo Keep this window open while playing.
echo Press Ctrl+C to stop the server.
echo.

call npm run dev -- --open
set "APP_EXIT=%errorlevel%"
echo.
echo The development server has stopped (exit code %APP_EXIT%).
echo You can close this window now, or press a key.
pause >nul
popd
exit /b %APP_EXIT%

:failed
echo.
echo ERROR: Could not install dependencies.
echo Read the error above. This window will remain open.
pause
popd
exit /b 1
