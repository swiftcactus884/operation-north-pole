@echo off
setlocal
cd /d "%~dp0"
set "runtime=node"
where node >nul 2>nul
if errorlevel 1 set "runtime=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if not exist "node_modules\vite\bin\vite.js" goto setup
if not exist "dist\index.html" goto setup
"%runtime%" node_modules\vite\bin\vite.js preview --configLoader native --host 127.0.0.1 --open
if errorlevel 1 pause
exit /b
:setup
echo Install Node.js and run npm ci and npm run build as described in README.md.
pause

