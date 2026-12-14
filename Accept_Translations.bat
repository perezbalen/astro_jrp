@echo off
setlocal
cd /d "%~dp0" || exit /b 1
node scripts/i18n/accept-conflicts.mjs %*
set "result=%errorlevel%"
echo.
if "%~1"=="" pause
exit /b %result%
