@echo off
echo.
echo AI Academy - One-Click Deployment
echo ====================================
echo.
echo This will automatically deploy your website with a free domain!
echo.
pause
powershell -ExecutionPolicy Bypass -File "deploy.ps1"
pause