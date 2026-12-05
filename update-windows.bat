@echo off
setlocal EnableExtensions
title IPL Franchise Manager - Update

set "PROJECT_BRANCH=feat/career-setup-preauction-ui"
set "PROJECT_DIR=%~dp0"

echo.
echo ============================================================
echo   IPL Franchise Manager - Safe Update
echo ============================================================

where git >nul 2>nul
if errorlevel 1 (
  echo ERROR: Git is required. Run setup-windows.bat first.
  pause
  exit /b 1
)

if not exist "%PROJECT_DIR%.git" (
  echo ERROR: This file must be run from inside the project Git checkout.
  pause
  exit /b 1
)

pushd "%PROJECT_DIR%"
for /f "delims=" %%S in ('git status --porcelain') do set "DIRTY=1"
if defined DIRTY (
  echo ERROR: Your working tree has local changes.
  echo The updater will not overwrite them.
  echo Commit or stash your changes, then run this updater again.
  popd
  pause
  exit /b 1
)

echo Fetching latest project changes...
git fetch origin
if errorlevel 1 goto :failed

git checkout "%PROJECT_BRANCH%"
if errorlevel 1 goto :failed

git pull --ff-only origin "%PROJECT_BRANCH%"
if errorlevel 1 goto :failed

popd
pushd "%PROJECT_DIR%prototype"
if errorlevel 1 goto :failed

if exist package-lock.json (
  echo Synchronizing dependencies from package-lock.json...
  call npm ci
) else (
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
echo.
echo Update complete. Run run-windows.bat to start the app.
pause
exit /b 0

:failed
popd
echo.
echo UPDATE FAILED. Review the error above. Your local changes were not overwritten.
pause
exit /b 1
