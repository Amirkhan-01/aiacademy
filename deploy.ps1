# AI Academy - Automated Deployment Script
# Choose your preferred hosting platform and get a free domain!

Write-Host ""
Write-Host "AI Academy - Automated Deployment" -ForegroundColor Blue
Write-Host "====================================" -ForegroundColor Blue
Write-Host ""

Write-Host "Choose your preferred hosting platform:" -ForegroundColor Green
Write-Host ""
Write-Host "1. Netlify (Recommended)" -ForegroundColor White
Write-Host "   Domain: your-site-name.netlify.app" -ForegroundColor Gray
Write-Host "   Features: Easy setup, great performance, automatic SSL" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Vercel" -ForegroundColor White  
Write-Host "   Domain: your-project-name.vercel.app" -ForegroundColor Gray
Write-Host "   Features: Excellent for React, fast deployments" -ForegroundColor Gray
Write-Host ""
Write-Host "3. GitHub Pages" -ForegroundColor White
Write-Host "   Domain: your-username.github.io/ai-academy" -ForegroundColor Gray
Write-Host "   Features: Free with GitHub, automatic from repository" -ForegroundColor Gray
Write-Host ""

do {
    $choice = Read-Host "Enter your choice (1, 2, or 3)"
} while ($choice -notin @("1", "2", "3"))

Write-Host ""
Write-Host "Starting deployment process..." -ForegroundColor Green
Write-Host ""

switch ($choice) {
    "1" {
        Write-Host "Deploying to Netlify..." -ForegroundColor Blue
        & ".\deploy-netlify.ps1"
    }
    "2" {
        Write-Host "Deploying to Vercel..." -ForegroundColor Blue
        & ".\deploy-vercel.ps1"
    }
    "3" {
        Write-Host "Deploying to GitHub Pages..." -ForegroundColor Blue
        & ".\deploy-github-pages.ps1"
    }
}

Write-Host ""
Write-Host "Deployment process completed!" -ForegroundColor Green
Write-Host "Your AI Academy website will be live shortly!" -ForegroundColor Green
Write-Host ""