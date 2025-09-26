# AI Academy - Instant Deployment Script
Write-Host "🚀 AI Academy - Instant Free Deployment" -ForegroundColor Green
Write-Host "=======================================" -ForegroundColor Green

$deployFolder = "ai-academy-deployment"
$projectName = "ai-academy-202509270032"

Write-Host ""
Write-Host "📦 Deployment Package Ready: $deployFolder" -ForegroundColor Cyan
Write-Host "🎯 Project Name: $projectName" -ForegroundColor Cyan
Write-Host ""

# Option 1: Vercel (Recommended)
Write-Host "🌟 OPTION 1: Vercel (Recommended - 30 seconds)" -ForegroundColor Yellow
Write-Host "1. Opening Vercel deployment page..." -ForegroundColor White
Start-Process "https://vercel.com/new"
Write-Host "2. Drag and drop the '$deployFolder' folder" -ForegroundColor White
Write-Host "3. Click 'Deploy' - Done!" -ForegroundColor White
Write-Host ""

# Option 2: Netlify
Write-Host "🌟 OPTION 2: Netlify (1 minute)" -ForegroundColor Yellow
Write-Host "1. Opening Netlify deployment page..." -ForegroundColor White
Start-Process "https://app.netlify.com/drop"
Write-Host "2. Drag and drop the '$deployFolder' folder" -ForegroundColor White
Write-Host "3. Get instant live URL!" -ForegroundColor White
Write-Host ""

# Show deployment folder location
Write-Host "📁 Deployment Folder Location:" -ForegroundColor Green
Write-Host "   $(Get-Location)\$deployFolder" -ForegroundColor White
Write-Host ""

# Open deployment folder
Write-Host "📂 Opening deployment folder..." -ForegroundColor Cyan
Start-Process "explorer.exe" -ArgumentList "$(Get-Location)\$deployFolder"

Write-Host ""
Write-Host "🎉 READY TO DEPLOY!" -ForegroundColor Green
Write-Host "==================" -ForegroundColor Green
Write-Host ""
Write-Host "✅ Website Features:" -ForegroundColor Blue
Write-Host "   • 10 comprehensive AI/ML courses" -ForegroundColor White
Write-Host "   • Fully responsive design" -ForegroundColor White
Write-Host "   • HTTPS enabled" -ForegroundColor White
Write-Host "   • SEO optimized" -ForegroundColor White
Write-Host "   • Progressive Web App ready" -ForegroundColor White
Write-Host ""
Write-Host "🌐 Your website will be live in under 1 minute!" -ForegroundColor Green
Write-Host "💰 Cost: FREE FOREVER!" -ForegroundColor Green
Write-Host ""
Write-Host "🎓 AI Academy is ready to educate the world!" -ForegroundColor Yellow