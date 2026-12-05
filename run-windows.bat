@echo off
setlocal EnableExtensions
title IPL Franchise Manager - Local App

set "PROJECT_DIR=%~dp0"
if not exist "%PROJECT_DIR%prototype\package.json" (
  echo ERROR: Project files not found. Run setup-windows.bat first.
  pause
  exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
  echo ERROR: Node.js is not installed or is not on PATH. Run setup-windows.bat.
  pause
  exit /b 1
)

pushd "%PROJECT_DIR%prototype"
if not exist node_modules (
  echo Dependencies are missing. Installing them now...
  if exist package-lock.json (
    call npm ci
  ) else (
    call npm install
  )
  if errorlevel 1 (
    popd
    pause
    exit /b 1
  )
)

echo Starting IPL Franchise Manager...
echo Open http://localhost:5173
echo Press Ctrl+C to stop the development server.
call npm run dev
popd
