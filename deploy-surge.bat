@echo off
cd /d "C:\Users\HP\OneDrive\??????? ????\website\ai-academy-deployment"
echo.
echo ========================================
echo   AI Academy - Surge.sh Deployment
echo ========================================
echo.
echo Installing Surge.sh...
npm install -g surge
echo.
echo Deploying your website...
echo Domain will be: ai-academy-free.surge.sh
echo.
surge . ai-academy-free.surge.sh
echo.
echo Your website is now live!
pause
