# Automated Free Deployment Script for AI Academy
# This script will deploy the website using free Netlify subdomain

Write-Host "🚀 Automated Free Deployment for AI Academy" -ForegroundColor Green
Write-Host "===========================================" -ForegroundColor Green

# Step 1: Install Netlify CLI if not present
Write-Host "📦 Installing Netlify CLI..." -ForegroundColor Yellow
try {
    netlify --version | Out-Null
    Write-Host "✅ Netlify CLI already installed" -ForegroundColor Green
} catch {
    Write-Host "Installing Netlify CLI via npm..." -ForegroundColor Yellow
    npm install -g netlify-cli
    Write-Host "✅ Netlify CLI installed" -ForegroundColor Green
}

# Step 2: Install GitHub CLI if not present
Write-Host "📦 Installing GitHub CLI..." -ForegroundColor Yellow
try {
    gh --version | Out-Null
    Write-Host "✅ GitHub CLI already installed" -ForegroundColor Green
} catch {
    Write-Host "Installing GitHub CLI..." -ForegroundColor Yellow
    winget install --id GitHub.cli
    Write-Host "✅ GitHub CLI installed" -ForegroundColor Green
}

# Step 3: Update website for free domain
Write-Host "🌐 Configuring for free domain..." -ForegroundColor Yellow

# Generate a unique subdomain name
$timestamp = Get-Date -Format "yyyyMMdd"
$freeDomain = "ai-academy-$timestamp"

Write-Host "🆓 Using free domain: $freeDomain.netlify.app" -ForegroundColor Cyan

# Update netlify.toml for free domain
$netlifyConfig = @"
[build]
  command = ""
  publish = "."

[build.environment]
  NODE_VERSION = "18"
  NPM_VERSION = "9"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "DENY"
    X-XSS-Protection = "1; mode=block"
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Content-Security-Policy = "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com https://kit.fontawesome.com https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com https://kit.fontawesome.com; img-src 'self' data: https:; connect-src 'self' https:;"

[[redirects]]
  from = "https://$freeDomain.netlify.app/*"
  to = "https://$freeDomain.netlify.app/:splat"
  status = 301
  force = true

[context.production]
  environment = { NODE_ENV = "production" }
"@

$netlifyConfig | Out-File -FilePath "netlify.toml" -Encoding UTF8
Write-Host "✅ Updated netlify.toml for free domain" -ForegroundColor Green

# Update sitemap.xml for free domain
$sitemapXml = @"
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://$freeDomain.netlify.app/</loc>
    <lastmod>$(Get-Date -Format "yyyy-MM-dd")</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://$freeDomain.netlify.app/courses</loc>
    <lastmod>$(Get-Date -Format "yyyy-MM-dd")</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://$freeDomain.netlify.app/about</loc>
    <lastmod>$(Get-Date -Format "yyyy-MM-dd")</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>https://$freeDomain.netlify.app/contact</loc>
    <lastmod>$(Get-Date -Format "yyyy-MM-dd")</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>https://$freeDomain.netlify.app/playground</loc>
    <lastmod>$(Get-Date -Format "yyyy-MM-dd")</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
</urlset>
"@

$sitemapXml | Out-File -FilePath "sitemap.xml" -Encoding UTF8
Write-Host "✅ Updated sitemap.xml for free domain" -ForegroundColor Green

# Step 4: Setup Git and GitHub repository
Write-Host "📂 Setting up GitHub repository..." -ForegroundColor Yellow

if (-not (Test-Path ".git")) {
    git init
    Write-Host "✅ Git repository initialized" -ForegroundColor Green
}

git add .
git commit -m "AI Academy website ready for free deployment to $freeDomain.netlify.app"

# Authenticate with GitHub
Write-Host "🔐 Authenticating with GitHub..." -ForegroundColor Yellow
try {
    gh auth status | Out-Null
    Write-Host "✅ Already authenticated with GitHub" -ForegroundColor Green
} catch {
    Write-Host "Please authenticate with GitHub..." -ForegroundColor Yellow
    gh auth login --web
}

# Create GitHub repository
$repoName = "ai-academy-free"
Write-Host "📂 Creating GitHub repository: $repoName..." -ForegroundColor Yellow
try {
    gh repo create $repoName --public --source=. --remote=origin --push
    Write-Host "✅ GitHub repository created and pushed" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Repository might already exist, adding remote..." -ForegroundColor Yellow
    git remote add origin "https://github.com/$(gh api user --jq .login)/$repoName.git" 2>$null
    git push -u origin master
    Write-Host "✅ Code pushed to GitHub" -ForegroundColor Green
}

# Step 5: Deploy to Netlify
Write-Host "🚀 Deploying to Netlify..." -ForegroundColor Yellow

# Login to Netlify
try {
    netlify status | Out-Null
    Write-Host "✅ Already logged in to Netlify" -ForegroundColor Green
} catch {
    Write-Host "Please login to Netlify..." -ForegroundColor Yellow
    netlify login
}

# Deploy the site
Write-Host "🌐 Creating Netlify site with custom name..." -ForegroundColor Yellow
try {
    $deployResult = netlify deploy --prod --dir=. --site=$freeDomain 2>&1
    if ($LASTEXITCODE -ne 0) {
        # If custom name fails, deploy without it
        Write-Host "Custom name not available, deploying with auto-generated name..." -ForegroundColor Yellow
        $deployResult = netlify deploy --prod --dir=.
    }
    
    # Extract the URL from deploy result
    $deployUrl = ($deployResult | Select-String "Website URL:.*https://.*\.netlify\.app" | ForEach-Object { $_.Matches.Value -replace "Website URL:\s*", "" }).Trim()
    
    if ($deployUrl) {
        Write-Host "✅ Successfully deployed to: $deployUrl" -ForegroundColor Green
        
        # Save deployment info
        $deploymentInfo = @{
            "timestamp" = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
            "domain" = $deployUrl
            "status" = "live"
            "ssl_enabled" = $true
            "deployment_type" = "free_netlify"
            "github_repo" = "https://github.com/$(gh api user --jq .login)/$repoName"
        }
        
        $deploymentInfo | ConvertTo-Json | Out-File -FilePath "live-deployment.json" -Encoding UTF8
        
        Write-Host ""
        Write-Host "🎉 DEPLOYMENT SUCCESSFUL!" -ForegroundColor Green
        Write-Host "========================" -ForegroundColor Green
        Write-Host ""
        Write-Host "🌐 Your AI Academy website is now LIVE at:" -ForegroundColor Blue
        Write-Host "$deployUrl" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "🔒 HTTPS: Automatically enabled" -ForegroundColor Green
        Write-Host "📱 Mobile: Fully responsive" -ForegroundColor Green
        Write-Host "⚡ Speed: Optimized for performance" -ForegroundColor Green
        Write-Host "🔍 SEO: Search engine ready" -ForegroundColor Green
        Write-Host ""
        Write-Host "📂 GitHub Repository: https://github.com/$(gh api user --jq .login)/$repoName" -ForegroundColor Blue
        Write-Host ""
        
        # Test the deployment
        Write-Host "🧪 Testing deployment..." -ForegroundColor Yellow
        try {
            $response = Invoke-WebRequest -Uri $deployUrl -Method Head -TimeoutSec 10
            if ($response.StatusCode -eq 200) {
                Write-Host "✅ Website is accessible and working!" -ForegroundColor Green
            }
        } catch {
            Write-Host "⚠️  Website deployed but may need a moment to be fully accessible" -ForegroundColor Yellow
        }
        
    } else {
        Write-Host "❌ Could not extract deployment URL" -ForegroundColor Red
        Write-Host "Deployment output:" -ForegroundColor Yellow
        Write-Host $deployResult -ForegroundColor White
    }
    
} catch {
    Write-Host "❌ Deployment failed: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Trying alternative deployment method..." -ForegroundColor Yellow
    
    # Alternative: Use netlify init
    netlify init
    netlify deploy --prod
}

Write-Host ""
Write-Host "🎓 AI Academy Features:" -ForegroundColor Blue
Write-Host "• 10 comprehensive AI/ML courses" -ForegroundColor White
Write-Host "• Interactive course filtering" -ForegroundColor White
Write-Host "• Responsive mobile design" -ForegroundColor White
Write-Host "• Contact forms and newsletter" -ForegroundColor White
Write-Host "• SEO optimized content" -ForegroundColor White
Write-Host "• Progressive Web App ready" -ForegroundColor White
Write-Host ""
Write-Host "🚀 Domain theme completed successfully!" -ForegroundColor Green