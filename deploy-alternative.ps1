# AI Academy - Alternative Deployment Methods
Write-Host "🚀 AI Academy - Alternative Deployment Solutions" -ForegroundColor Green
Write-Host "===============================================" -ForegroundColor Green

$projectName = "ai-academy-202509270032"
$deployFolder = "ai-academy-deployment"

Write-Host ""
Write-Host "🎯 Since drag-and-drop isn't working, let's try these alternatives:" -ForegroundColor Yellow
Write-Host ""

# Method 1: Direct Netlify Upload
Write-Host "📤 METHOD 1: Direct Netlify Upload" -ForegroundColor Cyan
Write-Host "1. Go to: https://app.netlify.com/" -ForegroundColor White
Write-Host "2. Click 'Add new site' → 'Deploy manually'" -ForegroundColor White
Write-Host "3. Browse and select files from: $deployFolder" -ForegroundColor White
Write-Host "4. Upload all files at once" -ForegroundColor White
Write-Host ""

# Method 2: GitHub + Automatic Deployment
Write-Host "📤 METHOD 2: GitHub + Auto Deploy (Recommended)" -ForegroundColor Cyan
Write-Host "1. Go to: https://github.com/new" -ForegroundColor White
Write-Host "2. Repository name: $projectName" -ForegroundColor White
Write-Host "3. Make it public" -ForegroundColor White
Write-Host "4. Create repository" -ForegroundColor White
Write-Host "5. Upload files from: $deployFolder" -ForegroundColor White
Write-Host "6. Then connect to Vercel/Netlify for auto-deploy" -ForegroundColor White
Write-Host ""

# Method 3: Surge.sh (Command line alternative)
Write-Host "📤 METHOD 3: Surge.sh (Simple)" -ForegroundColor Cyan
Write-Host "1. Open PowerShell in: $deployFolder" -ForegroundColor White
Write-Host "2. Run: npm install -g surge" -ForegroundColor White
Write-Host "3. Run: surge" -ForegroundColor White
Write-Host "4. Follow prompts to get instant URL" -ForegroundColor White
Write-Host ""

# Create a simple batch file for GitHub upload
$githubBatch = @"
@echo off
echo.
echo ========================================
echo   AI Academy - GitHub Repository Setup
echo ========================================
echo.
echo 1. Go to: https://github.com/new
echo 2. Repository name: $projectName
echo 3. Make it PUBLIC
echo 4. Create repository
echo 5. Upload files from: $deployFolder folder
echo.
echo After uploading to GitHub:
echo - Connect to Vercel: https://vercel.com/new
echo - Connect to Netlify: https://app.netlify.com/start
echo.
echo Your website will auto-deploy from GitHub!
echo.
pause
"@

$githubBatch | Out-File -FilePath "github-upload-guide.bat" -Encoding ASCII
Write-Host "✅ Created: github-upload-guide.bat" -ForegroundColor Green

# Create surge deployment script
$surgeScript = @"
@echo off
cd /d "$((Get-Location).Path)\$deployFolder"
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
"@

$surgeScript | Out-File -FilePath "deploy-surge.bat" -Encoding ASCII
Write-Host "✅ Created: deploy-surge.bat" -ForegroundColor Green

Write-Host ""
Write-Host "🎉 ALTERNATIVE DEPLOYMENT OPTIONS READY!" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Green
Write-Host ""
Write-Host "🚀 Choose your preferred method:" -ForegroundColor Yellow
Write-Host ""
Write-Host "   Option A: Run 'github-upload-guide.bat'" -ForegroundColor White
Write-Host "   Option B: Run 'deploy-surge.bat'" -ForegroundColor White
Write-Host "   Option C: Manual Netlify upload" -ForegroundColor White
Write-Host ""
Write-Host "📁 All files ready in: $deployFolder" -ForegroundColor Blue
Write-Host "💰 All options are FREE!" -ForegroundColor Green
Write-Host ""
Write-Host "🎓 Your AI Academy will be live in 2-3 minutes!" -ForegroundColor Yellow