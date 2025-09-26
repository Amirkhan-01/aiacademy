# Automated GitHub Pages Deployment Script
Write-Host "Starting Automated GitHub Pages Deployment..." -ForegroundColor Green

# Check if Git is initialized
if (-not (Test-Path ".git")) {
    Write-Host "Initializing Git repository..." -ForegroundColor Yellow
    git init
}

# Create GitHub Actions workflow
Write-Host "Creating GitHub Actions workflow..." -ForegroundColor Yellow
New-Item -ItemType Directory -Force -Path ".github/workflows"

$workflowContent = @"
name: Deploy to GitHub Pages

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    
    steps:
    - name: Checkout
      uses: actions/checkout@v3
      
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        cache: 'npm'
        cache-dependency-path: client/package-lock.json
        
    - name: Install dependencies
      run: |
        cd client
        npm ci
        
    - name: Build
      run: |
        cd client
        npm run build
        
    - name: Deploy to GitHub Pages
      uses: peaceiris/actions-gh-pages@v3
      if: github.ref == 'refs/heads/main'
      with:
        github_token: `${{ secrets.GITHUB_TOKEN }}
        publish_dir: ./client/dist
"@

Set-Content -Path ".github/workflows/deploy.yml" -Value $workflowContent

# Add all files
Write-Host "Adding files to Git..." -ForegroundColor Yellow
git add .

# Commit changes
Write-Host "Committing changes..." -ForegroundColor Yellow
git commit -m "Initial deployment commit with GitHub Actions - AI Academy"

# Check if GitHub CLI is available
$ghAvailable = Get-Command gh -ErrorAction SilentlyContinue
if ($ghAvailable) {
    Write-Host "Creating GitHub repository..." -ForegroundColor Yellow
    gh repo create ai-academy --public --source=. --remote=origin --push
    
    Write-Host "Enabling GitHub Pages..." -ForegroundColor Yellow
    gh api repos/:owner/:repo/pages -X POST -f source.branch=gh-pages -f source.path=/
} else {
    Write-Host "WARNING: GitHub CLI not found. Please:" -ForegroundColor Red
    Write-Host "1. Go to https://github.com/new" -ForegroundColor White
    Write-Host "2. Create repository named 'ai-academy'" -ForegroundColor White
    Write-Host "3. Run these commands:" -ForegroundColor White
    Write-Host "   git remote add origin https://github.com/YOUR_USERNAME/ai-academy.git" -ForegroundColor Cyan
    Write-Host "   git push -u origin main" -ForegroundColor Cyan
    Write-Host "4. Go to repository Settings > Pages" -ForegroundColor White
    Write-Host "5. Set source to 'GitHub Actions'" -ForegroundColor White
    Write-Host ""
}

Write-Host "GitHub Pages setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Your domain will be: YOUR_USERNAME.github.io/ai-academy" -ForegroundColor Green