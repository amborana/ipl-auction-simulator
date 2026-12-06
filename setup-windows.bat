@echo off
setlocal EnableExtensions
title IPL Franchise Manager - Windows Setup

set "REPO_URL=https://github.com/amborana/ipl-auction-simulator.git"
set "PROJECT_BRANCH=feat/career-setup-preauction-ui"
set "INSTALL_DIR=%USERPROFILE%\source\ipl-franchise-manager"
set "PROJECT_DIR=%~dp0"

echo.
echo ============================================================
echo   IPL Franchise Manager - First-time Windows Setup
echo ============================================================
echo.

where git >nul 2>nul
if errorlevel 1 (
  echo Git was not found. Trying to install Git with Windows Package Manager...
  where winget >nul 2>nul
  if errorlevel 1 (
    echo ERROR: Install Git for Windows first: https://git-scm.com/download/win
    pause
    exit /b 1
  )
  winget install --id Git.Git -e --source winget --accept-package-agreements --accept-source-agreements
  if errorlevel 1 (
    echo ERROR: Git installation failed. Install it manually and rerun this file.
    pause
    exit /b 1
  )
  set "PATH=%ProgramFiles%\Git\cmd;%ProgramFiles%\Git\bin;%PATH%"
)

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Trying to install Node.js LTS...
  where winget >nul 2>nul
  if errorlevel 1 (
    echo ERROR: Install Node.js 20 or newer: https://nodejs.org/
    pause
    exit /b 1
  )
  winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-package-agreements --accept-source-agreements
  if errorlevel 1 (
    echo ERROR: Node.js installation failed. Install it manually and rerun this file.
    pause
    exit /b 1
  )
  set "PATH=%ProgramFiles%\nodejs;%APPDATA%\npm;%PATH%"
)

where npm >nul 2>nul
if errorlevel 1 (
  echo ERROR: npm is not on PATH. Close this window, open a new one, and rerun setup.
  pause
  exit /b 1
)

for /f "delims=" %%V in ('node -p "Number(process.versions.node.split('.')[0])"') do set "NODE_MAJOR=%%V"
if not defined NODE_MAJOR (
  echo ERROR: Could not determine Node.js version.
  pause
  exit /b 1
)
if %NODE_MAJOR% LSS 20 (
  echo ERROR: Node.js 20 or newer is required. Current version:
  node --version
  echo Install the current LTS release from https://nodejs.org/
  pause
  exit /b 1
)

if not exist "%PROJECT_DIR%prototype\package.json" (
  echo This script is not inside a project checkout. Cloning the app...
  if not exist "%USERPROFILE%\source" mkdir "%USERPROFILE%\source"
  if exist "%INSTALL_DIR%" (
    echo ERROR: %INSTALL_DIR% already exists but is not a valid project checkout.
    echo Rename or remove that folder, then rerun setup.
    pause
    exit /b 1
  )
  git clone --branch "%PROJECT_BRANCH%" "%REPO_URL%" "%INSTALL_DIR%"
  if errorlevel 1 (
    echo ERROR: Could not clone the project.
    pause
    exit /b 1
  )
  set "PROJECT_DIR=%INSTALL_DIR%\"
)

echo.
echo Git: 
git --version
echo Node:
node --version
echo npm:
npm --version

pushd "%PROJECT_DIR%prototype"
if errorlevel 1 (
  echo ERROR: Could not open the prototype folder.
  pause
  exit /b 1
)

if exist package-lock.json (
  echo Installing exact locked dependencies...
  call npm ci
) else (
  echo Installing project dependencies...
  call npm install
)
if errorlevel 1 goto :failed

echo.
echo Running type checks...
call npm run typecheck
if errorlevel 1 goto :failed

echo.
echo Running automated tests...
call npm test
if errorlevel 1 goto :failed

echo.
echo Creating production build...
call npm run build
if errorlevel 1 goto :failed

popd
if /I "%~1"=="--no-launch" (
  echo.
  echo Setup checks and production build completed successfully.
  exit /b 0
)
echo.
echo ============================================================
echo   Setup complete!
echo   Starting the local development server...
echo   Open http://localhost:5173 in your browser.
echo   Keep this window open while using the app.
echo ============================================================
call "%PROJECT_DIR%run-windows.bat"
exit /b %errorlevel%

:failed
popd
echo.
echo SETUP STOPPED: A dependency install, test, typecheck, or build step failed.
echo Read the error above, fix it, and rerun setup-windows.bat.
pause
exit /b 1
