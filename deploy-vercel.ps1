# Automated Vercel Deployment Script
Write-Host "Starting Automated Vercel Deployment..." -ForegroundColor Green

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

# Check if Vercel CLI is available
$vercelAvailable = Get-Command vercel -ErrorAction SilentlyContinue
if ($vercelAvailable) {
    Write-Host "Deploying to Vercel..." -ForegroundColor Yellow
    Set-Location client
    vercel --prod
    Set-Location ..
} else {
    Write-Host "Repository setup complete!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Next steps for Vercel:" -ForegroundColor Blue
    Write-Host "1. Go to https://vercel.com" -ForegroundColor White
    Write-Host "2. Sign up/login with GitHub" -ForegroundColor White
    Write-Host "3. Click 'New Project'" -ForegroundColor White
    Write-Host "4. Import your 'ai-academy' repository" -ForegroundColor White
    Write-Host "5. Set root directory to: client" -ForegroundColor Cyan
    Write-Host "6. Click 'Deploy'" -ForegroundColor White
    Write-Host ""
    Write-Host "Your domain will be: YOUR_PROJECT_NAME.vercel.app" -ForegroundColor Green
}