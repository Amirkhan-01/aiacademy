# Automated GitHub Pages Deployment for AI Academy
# This script will deploy the website using free GitHub Pages

Write-Host "🚀 Automated GitHub Pages Deployment for AI Academy" -ForegroundColor Green
Write-Host "=================================================" -ForegroundColor Green

# Generate unique repository name
$timestamp = Get-Date -Format "yyyyMMddHHmm"
$repoName = "ai-academy-$timestamp"
$username = "your-username" # Will be updated after we get the actual username

Write-Host "📂 Repository name: $repoName" -ForegroundColor Cyan

# Step 1: Update website for GitHub Pages domain
Write-Host "🌐 Configuring for GitHub Pages..." -ForegroundColor Yellow

# We'll use a placeholder that will be updated after we know the username
$freeDomain = "USERNAME.github.io/$repoName"

# Update sitemap.xml for GitHub Pages
$sitemapXml = @"
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://$freeDomain/</loc>
    <lastmod>$(Get-Date -Format "yyyy-MM-dd")</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://$freeDomain/#courses</loc>
    <lastmod>$(Get-Date -Format "yyyy-MM-dd")</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://$freeDomain/#about</loc>
    <lastmod>$(Get-Date -Format "yyyy-MM-dd")</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>https://$freeDomain/#contact</loc>
    <lastmod>$(Get-Date -Format "yyyy-MM-dd")</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
</urlset>
"@

$sitemapXml | Out-File -FilePath "sitemap.xml" -Encoding UTF8
Write-Host "✅ Updated sitemap.xml for GitHub Pages" -ForegroundColor Green

# Create GitHub Pages specific configuration
$githubPagesConfig = @"
# GitHub Pages Configuration for AI Academy

## Deployment Information
- **Platform**: GitHub Pages (Free)
- **Repository**: $repoName
- **Domain**: Will be available at https://USERNAME.github.io/$repoName
- **SSL**: Automatically enabled by GitHub
- **CDN**: GitHub's global CDN

## Features
- ✅ Free hosting forever
- ✅ Automatic HTTPS
- ✅ Global CDN
- ✅ Custom domain support (optional)
- ✅ Automatic deployments on push

## Manual Steps Required
Since GitHub CLI is not available, please follow these steps:

### 1. Create GitHub Repository
1. Go to https://github.com/new
2. Repository name: `$repoName`
3. Make it **Public**
4. Don't initialize with README (we have files already)
5. Click "Create repository"

### 2. Push Code to GitHub
Run these commands in your terminal:
```
git remote add origin https://github.com/YOUR_USERNAME/$repoName.git
git branch -M main
git push -u origin main
```

### 3. Enable GitHub Pages
1. Go to your repository on GitHub
2. Click "Settings" tab
3. Scroll down to "Pages" section
4. Under "Source", select "Deploy from a branch"
5. Select "main" branch and "/ (root)" folder
6. Click "Save"

### 4. Get Your Live URL
After 5-10 minutes, your site will be live at:
https://YOUR_USERNAME.github.io/$repoName

## Repository URL Template
https://github.com/YOUR_USERNAME/$repoName

Replace YOUR_USERNAME with your actual GitHub username.
"@

$githubPagesConfig | Out-File -FilePath "GITHUB-PAGES-SETUP.md" -Encoding UTF8
Write-Host "✅ Created GitHub Pages setup guide" -ForegroundColor Green

# Step 2: Setup Git repository
Write-Host "📂 Setting up Git repository..." -ForegroundColor Yellow

if (-not (Test-Path ".git")) {
    git init
    Write-Host "✅ Git repository initialized" -ForegroundColor Green
}

# Add all files and commit
git add .
git commit -m "AI Academy website ready for GitHub Pages deployment"
Write-Host "✅ All files committed to Git" -ForegroundColor Green

# Create deployment status
$deploymentStatus = @{
    "timestamp" = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    "platform" = "GitHub Pages"
    "repository_name" = $repoName
    "status" = "ready-for-manual-setup"
    "estimated_url" = "https://USERNAME.github.io/$repoName"
    "ssl_enabled" = $true
    "cost" = "Free forever"
    "next_steps" = @(
        "Create GitHub repository: $repoName",
        "Push code to GitHub",
        "Enable GitHub Pages in repository settings",
        "Wait 5-10 minutes for deployment"
    )
}

$deploymentStatus | ConvertTo-Json -Depth 3 | Out-File -FilePath "github-pages-status.json" -Encoding UTF8
Write-Host "✅ Created deployment status file" -ForegroundColor Green

Write-Host ""
Write-Host "🎉 GITHUB PAGES SETUP COMPLETE!" -ForegroundColor Green
Write-Host "===============================" -ForegroundColor Green
Write-Host ""
Write-Host "📂 Repository Name: $repoName" -ForegroundColor Blue
Write-Host "🌐 Future URL: https://YOUR_USERNAME.github.io/$repoName" -ForegroundColor Blue
Write-Host "💰 Cost: FREE FOREVER!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Next Steps (Manual - 5 minutes):" -ForegroundColor Yellow
Write-Host "1. Go to https://github.com/new" -ForegroundColor White
Write-Host "2. Repository name: $repoName" -ForegroundColor White
Write-Host "3. Make it Public, don't initialize" -ForegroundColor White
Write-Host "4. Run the git commands shown above" -ForegroundColor White
Write-Host "5. Enable GitHub Pages in Settings" -ForegroundColor White
Write-Host ""
Write-Host "📖 Read GITHUB-PAGES-SETUP.md for detailed instructions" -ForegroundColor Cyan
Write-Host ""
Write-Host "🎓 Your AI Academy website will be live in 10 minutes!" -ForegroundColor Green

# Let's also create a simple batch file for the git commands
$gitCommands = @"
@echo off
echo Setting up GitHub repository...
echo.
echo Please replace YOUR_USERNAME with your actual GitHub username in the command below:
echo.
echo git remote add origin https://github.com/YOUR_USERNAME/$repoName.git
echo git branch -M main  
echo git push -u origin main
echo.
pause
"@

$gitCommands | Out-File -FilePath "setup-github-repo.bat" -Encoding ASCII
Write-Host "✅ Created setup-github-repo.bat for easy git commands" -ForegroundColor Green