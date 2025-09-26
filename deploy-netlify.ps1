# Automated Netlify Deployment Script
Write-Host "Starting Automated Netlify Deployment..." -ForegroundColor Green

# Check if Git is initialized
if (-not (Test-Path ".git")) {
    Write-Host "Initializing Git repository..." -ForegroundColor Yellow
    git init
}

# Add all files
Write-Host "Adding files to Git..." -ForegroundColor Yellow
git add .

# Commit changes
Write-Host "Committing changes..." -ForegroundColor Yellow
git commit -m "Initial deployment commit - AI Academy"

# Check if GitHub CLI is available
$ghAvailable = Get-Command gh -ErrorAction SilentlyContinue
if ($ghAvailable) {
    Write-Host "Creating GitHub repository..." -ForegroundColor Yellow
    gh repo create ai-academy --public --source=. --remote=origin --push
} else {
    Write-Host "WARNING: GitHub CLI not found. Please:" -ForegroundColor Red
    Write-Host "1. Go to https://github.com/new" -ForegroundColor White
    Write-Host "2. Create repository named 'ai-academy'" -ForegroundColor White
    Write-Host "3. Run these commands:" -ForegroundColor White
    Write-Host "   git remote add origin https://github.com/YOUR_USERNAME/ai-academy.git" -ForegroundColor Cyan
    Write-Host "   git push -u origin main" -ForegroundColor Cyan
    Write-Host ""
}

Write-Host "Repository setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps for Netlify:" -ForegroundColor Blue
Write-Host "1. Go to https://netlify.com" -ForegroundColor White
Write-Host "2. Sign up/login with GitHub" -ForegroundColor White
Write-Host "3. Click 'New site from Git'" -ForegroundColor White
Write-Host "4. Select your 'ai-academy' repository" -ForegroundColor White
Write-Host "5. Set build settings:" -ForegroundColor White
Write-Host "   - Base directory: client" -ForegroundColor Cyan
Write-Host "   - Build command: npm run build" -ForegroundColor Cyan
Write-Host "   - Publish directory: client/dist" -ForegroundColor Cyan
Write-Host "6. Click 'Deploy site'" -ForegroundColor White
Write-Host ""
Write-Host "Your domain will be: YOUR_SITE_NAME.netlify.app" -ForegroundColor Green