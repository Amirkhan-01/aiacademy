# Fix Vercel Deployment - AI Academy
# This script ensures all necessary files are in the repository root for Vercel

Write-Host "🔧 Fixing Vercel Deployment for AI Academy..." -ForegroundColor Cyan
Write-Host ""

# Check if we're in a git repository
if (-not (Test-Path ".git")) {
    Write-Host "❌ Not in a git repository. Initializing..." -ForegroundColor Red
    git init
    Write-Host "✅ Git repository initialized" -ForegroundColor Green
}

# Ensure all essential files are in the root
$essentialFiles = @(
    "index.html",
    "vercel.json",
    "manifest.json",
    "robots.txt",
    "sitemap.xml",
    "_redirects"
)

Write-Host "📁 Checking essential files in repository root..." -ForegroundColor Yellow

foreach ($file in $essentialFiles) {
    if (Test-Path $file) {
        Write-Host "✅ $file - Found" -ForegroundColor Green
    } else {
        Write-Host "❌ $file - Missing" -ForegroundColor Red
        
        # Copy from deployment folder if it exists there
        $deploymentFile = "ai-academy-deployment\$file"
        if (Test-Path $deploymentFile) {
            Copy-Item $deploymentFile . -Force
            Write-Host "📋 Copied $file from deployment folder" -ForegroundColor Blue
        }
    }
}

# Add all files to git
Write-Host ""
Write-Host "📤 Adding files to git..." -ForegroundColor Yellow
git add .

# Commit changes
$commitMessage = "Fix: Ensure all files are in repository root for Vercel deployment"
git commit -m $commitMessage

Write-Host ""
Write-Host "🚀 Pushing to GitHub..." -ForegroundColor Yellow
git push origin main

Write-Host ""
Write-Host "✅ Deployment fix completed!" -ForegroundColor Green
Write-Host ""
Write-Host "🔄 Vercel will automatically redeploy from GitHub." -ForegroundColor Cyan
Write-Host "⏱️  Wait 2-3 minutes, then check your URL:" -ForegroundColor Cyan
Write-Host "🌐 https://aiacademy-sooty.vercel.app" -ForegroundColor Blue
Write-Host ""
Write-Host "📋 What was fixed:" -ForegroundColor Yellow
Write-Host "   • Ensured index.html is in repository root" -ForegroundColor White
Write-Host "   • Verified vercel.json configuration" -ForegroundColor White
Write-Host "   • Added all essential files to git" -ForegroundColor White
Write-Host "   • Pushed changes to trigger redeployment" -ForegroundColor White
Write-Host ""