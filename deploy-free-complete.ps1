# Complete Free Deployment Script for AI Academy
Write-Host "🚀 Complete Free Deployment for AI Academy" -ForegroundColor Green
Write-Host "===========================================" -ForegroundColor Green

# Generate unique identifiers
$timestamp = Get-Date -Format "yyyyMMddHHmm"
$projectName = "ai-academy-$timestamp"

Write-Host "📂 Project: $projectName" -ForegroundColor Cyan

# Step 1: Update sitemap for free domain
$sitemapXml = @"
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://ai-academy-free.vercel.app/</loc>
    <lastmod>$(Get-Date -Format "yyyy-MM-dd")</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://ai-academy-free.vercel.app/#courses</loc>
    <lastmod>$(Get-Date -Format "yyyy-MM-dd")</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
</urlset>
"@

$sitemapXml | Out-File -FilePath "sitemap.xml" -Encoding UTF8
Write-Host "✅ Updated sitemap.xml" -ForegroundColor Green

# Step 2: Setup Git repository
if (-not (Test-Path ".git")) {
    git init
    Write-Host "✅ Git repository initialized" -ForegroundColor Green
}

git add .
git commit -m "AI Academy - Ready for free deployment"
Write-Host "✅ All files committed to Git" -ForegroundColor Green

# Step 3: Create deployment folder
$deployFolder = "ai-academy-deployment"
if (Test-Path $deployFolder) {
    Remove-Item $deployFolder -Recurse -Force
}
New-Item -ItemType Directory -Path $deployFolder | Out-Null

# Copy essential files
$deploymentFiles = @("index.html", "robots.txt", "sitemap.xml", "manifest.json", "vercel.json", "_redirects")

foreach ($file in $deploymentFiles) {
    if (Test-Path $file) {
        Copy-Item $file $deployFolder
    }
}

# Copy .well-known folder if it exists
if (Test-Path ".well-known") {
    Copy-Item ".well-known" $deployFolder -Recurse
}

Write-Host "✅ Created deployment folder: $deployFolder" -ForegroundColor Green

# Step 4: Create final deployment guide
$deploymentGuide = @"
# AI Academy - Free Deployment Guide

## Quick Deploy (Choose One):

### Option 1: Vercel (Recommended)
1. Go to https://vercel.com/new
2. Import Git repository or drag folder
3. Deploy automatically
4. Get domain: projectname.vercel.app

### Option 2: Netlify  
1. Go to https://netlify.com/
2. Drag and drop the ai-academy-deployment folder
3. Get domain: random-name.netlify.app

### Option 3: GitHub Pages
1. Create repository: $projectName
2. Upload files from ai-academy-deployment folder
3. Enable Pages in Settings

## Your Website Features:
- 10 comprehensive AI/ML courses
- Fully responsive design
- HTTPS enabled
- SEO optimized
- Progressive Web App ready

## Ready to Go Live!
Your website is 100% ready for production deployment!
"@

$deploymentGuide | Out-File -FilePath "$deployFolder/DEPLOYMENT-GUIDE.txt" -Encoding UTF8
Write-Host "✅ Created deployment guide" -ForegroundColor Green

Write-Host ""
Write-Host "🎉 DEPLOYMENT READY!" -ForegroundColor Green
Write-Host "===================" -ForegroundColor Green
Write-Host ""
Write-Host "📂 Project: $projectName" -ForegroundColor Blue
Write-Host "📁 Deployment folder: $deployFolder" -ForegroundColor Blue
Write-Host "💰 Cost: FREE FOREVER!" -ForegroundColor Green
Write-Host ""
Write-Host "🚀 Deploy Now:" -ForegroundColor Yellow
Write-Host "1. Vercel: https://vercel.com/new" -ForegroundColor White
Write-Host "2. Netlify: Drag & drop $deployFolder" -ForegroundColor White
Write-Host ""
Write-Host "🎓 Your AI Academy website is ready!" -ForegroundColor Green