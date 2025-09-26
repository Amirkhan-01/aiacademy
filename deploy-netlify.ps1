# Automated Netlify Deployment Script for AI Academy
# Domain: aiacademy.com
Write-Host "Starting AI Academy Deployment to aiacademy.com..." -ForegroundColor Green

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
git commit -m "Deploy AI Academy to aiacademy.com - $(Get-Date -Format 'yyyy-MM-dd HH:mm')"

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
Write-Host "Netlify Deployment for aiacademy.com:" -ForegroundColor Blue
Write-Host "1. Go to https://netlify.com" -ForegroundColor White
Write-Host "2. Sign up/login with GitHub" -ForegroundColor White
Write-Host "3. Click 'New site from Git'" -ForegroundColor White
Write-Host "4. Select your 'ai-academy' repository" -ForegroundColor White
Write-Host "5. Set build settings:" -ForegroundColor White
Write-Host "   - Base directory: (leave empty for static HTML)" -ForegroundColor Cyan
Write-Host "   - Build command: (leave empty for static HTML)" -ForegroundColor Cyan
Write-Host "   - Publish directory: . (root directory)" -ForegroundColor Cyan
Write-Host "6. Click 'Deploy site'" -ForegroundColor White
Write-Host "7. After deployment, go to Domain settings" -ForegroundColor White
Write-Host "8. Add custom domain: aiacademy.com" -ForegroundColor Cyan
Write-Host "9. Configure DNS records as instructed by Netlify" -ForegroundColor White
Write-Host ""
Write-Host "Your website will be available at: https://aiacademy.com" -ForegroundColor Green
Write-Host "Temporary URL: YOUR_SITE_NAME.netlify.app" -ForegroundColor Yellow