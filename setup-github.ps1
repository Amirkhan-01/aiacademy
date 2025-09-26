# GitHub Repository Setup Script for AI Academy
# Run this after restarting your terminal

Write-Host "🐙 GitHub Repository Setup for AI Academy" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Green

# Check if GitHub CLI is available
if (Get-Command gh -ErrorAction SilentlyContinue) {
    Write-Host "✅ GitHub CLI found" -ForegroundColor Green
    
    # Check authentication status
    try {
        $authStatus = gh auth status 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Already authenticated with GitHub" -ForegroundColor Green
        } else {
            Write-Host "🔐 Authenticating with GitHub..." -ForegroundColor Yellow
            gh auth login --web
        }
        
        # Create repository
        Write-Host "📦 Creating GitHub repository..." -ForegroundColor Yellow
        gh repo create ai-academy --public --description "AI Academy - Comprehensive AI/ML Learning Platform for aiacademy.com" --homepage "https://aiacademy.com"
        
        # Set up git remote
        $username = gh api user --jq .login
        Write-Host "👤 GitHub username: $username" -ForegroundColor Cyan
        
        # Check if remote already exists
        $remoteExists = git remote get-url origin 2>$null
        if ($remoteExists) {
            Write-Host "⚠️  Remote 'origin' already exists, removing..." -ForegroundColor Yellow
            git remote remove origin
        }
        
        git remote add origin "https://github.com/$username/ai-academy.git"
        git branch -M main
        git push -u origin main
        
        Write-Host "✅ Repository created and code pushed!" -ForegroundColor Green
        Write-Host "🌐 Repository URL: https://github.com/$username/ai-academy" -ForegroundColor Cyan
        
    } catch {
        Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
        Write-Host "Please try running: gh auth login" -ForegroundColor Yellow
    }
    
} else {
    Write-Host "❌ GitHub CLI not found in PATH" -ForegroundColor Red
    Write-Host "Please restart your terminal and try again" -ForegroundColor Yellow
    Write-Host "Or manually create repository at: https://github.com/new" -ForegroundColor Blue
}

Write-Host ""
Write-Host "📋 Manual Setup (if needed):" -ForegroundColor Blue
Write-Host "1. Go to https://github.com/new" -ForegroundColor White
Write-Host "2. Repository name: ai-academy" -ForegroundColor White
Write-Host "3. Description: AI Academy - Comprehensive AI/ML Learning Platform for aiacademy.com" -ForegroundColor White
Write-Host "4. Set as Public" -ForegroundColor White
Write-Host "5. Don't initialize with README" -ForegroundColor White
Write-Host "6. Create repository" -ForegroundColor White
Write-Host "7. Run these commands:" -ForegroundColor White
Write-Host "   git remote add origin https://github.com/YOUR_USERNAME/ai-academy.git" -ForegroundColor Cyan
Write-Host "   git branch -M main" -ForegroundColor Cyan
Write-Host "   git push -u origin main" -ForegroundColor Cyan