@echo off
setlocal
cd /d "%~dp0" || exit /b 1
node scripts/publish-site.mjs %*
set "result=%errorlevel%"
echo.
pause
exit /b %result%
