# Windows Local Setup and Updates

This project includes three Windows Command Prompt scripts in the repository root:

- `setup-windows.bat` — first-time setup, dependency installation, typecheck, tests, production build, then starts the app.
- `update-windows.bat` — safely fetches the latest configured project branch, updates npm dependencies, runs typecheck/tests/build.
- `run-windows.bat` — starts the local Vite development server and asks Vite to open the browser automatically.

## Requirements

- Windows 10 or 11
- Git for Windows
- Node.js 20 or newer (LTS recommended), including npm
- Internet access for the initial clone and dependency installation

The setup script attempts to install Git and Node.js LTS using Windows Package Manager (`winget`) if they are missing. If winget is unavailable, install them from [git-scm.com](https://git-scm.com/download/win) and [nodejs.org](https://nodejs.org/), then rerun the script.

## First-time setup

1. Download/clone this repository or obtain the setup script from the repository.
2. Open the project folder in File Explorer.
3. Double-click `setup-windows.bat`.
4. If this is a fresh standalone copy rather than a Git checkout, the script clones the configured branch into `%USERPROFILE%\source\ipl-franchise-manager`.
5. The script installs dependencies, runs checks and starts the dev server.
6. Open [http://localhost:5173](http://localhost:5173).

Keep the command window open while using the development server.

## Update the project later

Double-click `update-windows.bat`. It fetches and fast-forward updates the configured branch, synchronizes dependencies, runs the checks and builds the app.

The updater intentionally stops if it detects uncommitted local changes. Commit or stash those changes first; it will not silently discard your work.

After a successful update, the updater automatically launches `run-windows.bat`; Vite opens the browser. To launch later, double-click `run-windows.bat`.

## Current branch setting

The scripts currently use `chore/windows-local-setup`, which contains both the current browser prototype and the Windows scripts. When this setup change is merged into the career UI branch, change `PROJECT_BRANCH` in both batch files to `feat/career-setup-preauction-ui`. Once that feature is merged to the default branch, change it again to `main` (or the repository's then-current default branch).

## Important scope note

These scripts update the local Git checkout and npm dependencies when you run them. They do not install a background updater, change Windows settings, or automatically update the app on a schedule. The dev server is a local development build, not a production installer.


## Windows devices enforcing native-code signing policies

Some Windows systems enforce user-mode Code Integrity policies that reject unsigned native Node.js addons. The prototype configures npm to resolve Vite's Rollup dependency to `@rollup/wasm-node` through an npm override, avoiding Rollup's platform-specific `.node` addon. This is a compatibility workaround, not a request to weaken or disable Windows security.

After pulling the change, perform a clean dependency install from Command Prompt:

```cmd
cd /d "D:\\Git\\IPL Manager\\ipl-auction-simulator"
git pull origin chore/windows-local-setup
cd /d "D:\\Git\\IPL Manager\\ipl-auction-simulator\\prototype"
rmdir /s /q node_modules
npm.cmd install
npm.cmd run dev -- --open
```

Use the actual path of your checkout if it differs. `npm.cmd` avoids PowerShell's separate `npm.ps1` execution-policy restriction. If Windows blocks the WebAssembly package or another dependency, stop and inspect the Code Integrity event rather than disabling the policy.
