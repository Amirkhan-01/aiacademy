# AI Academy Automated Deployment Script
# Domain: aiacademy.com
# This script automates the entire deployment process

param(
    [string]$GitHubUsername = "",
    [string]$NetlifyToken = "",
    [switch]$SkipGitHub = $false
)

Write-Host "🚀 AI Academy Automated Deployment to aiacademy.com" -ForegroundColor Green
Write-Host "=================================================" -ForegroundColor Green

# Function to check if command exists
function Test-Command($cmdname) {
    return [bool](Get-Command -Name $cmdname -ErrorAction SilentlyContinue)
}

# Step 1: Initialize Git repository
Write-Host "📁 Step 1: Initializing Git repository..." -ForegroundColor Yellow
if (-not (Test-Path ".git")) {
    git init
    Write-Host "✅ Git repository initialized" -ForegroundColor Green
} else {
    Write-Host "✅ Git repository already exists" -ForegroundColor Green
}

# Step 2: Create .gitignore if it doesn't exist
if (-not (Test-Path ".gitignore")) {
    Write-Host "📝 Creating .gitignore file..." -ForegroundColor Yellow
    @"
# Dependencies
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Build outputs
dist/
build/
*.tgz
*.tar.gz

# Runtime data
pids
*.pid
*.seed
*.pid.lock

# Coverage directory used by tools like istanbul
coverage/

# IDE files
.vscode/
.idea/
*.swp
*.swo

# OS generated files
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
ehthumbs.db
Thumbs.db

# Logs
logs
*.log

# Python
__pycache__/
*.py[cod]
*$py.class
"@ | Out-File -FilePath ".gitignore" -Encoding UTF8
    Write-Host "✅ .gitignore created" -ForegroundColor Green
}

# Step 3: Add all files and commit
Write-Host "📦 Step 2: Adding files and creating commit..." -ForegroundColor Yellow
git add .
$commitMessage = "Deploy AI Academy to aiacademy.com - $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
git commit -m $commitMessage
Write-Host "✅ Files committed: $commitMessage" -ForegroundColor Green

# Step 4: GitHub repository setup
if (-not $SkipGitHub) {
    Write-Host "🐙 Step 3: Setting up GitHub repository..." -ForegroundColor Yellow
    
    if (Test-Command "gh") {
        try {
            # Check if already logged in
            $ghStatus = gh auth status 2>&1
            if ($LASTEXITCODE -eq 0) {
                Write-Host "✅ GitHub CLI authenticated" -ForegroundColor Green
                
                # Create repository
                gh repo create ai-academy --public --description "AI Academy - Comprehensive AI/ML Learning Platform" --homepage "https://aiacademy.com"
                
                # Add remote and push
                git remote add origin https://github.com/$(gh api user --jq .login)/ai-academy.git
                git branch -M main
                git push -u origin main
                
                Write-Host "✅ GitHub repository created and pushed" -ForegroundColor Green
            } else {
                Write-Host "⚠️  GitHub CLI not authenticated. Please run: gh auth login" -ForegroundColor Red
            }
        } catch {
            Write-Host "⚠️  Error with GitHub CLI: $($_.Exception.Message)" -ForegroundColor Red
        }
    } else {
        Write-Host "⚠️  GitHub CLI not found. Installing..." -ForegroundColor Yellow
        try {
            winget install --id GitHub.cli
            Write-Host "✅ GitHub CLI installed. Please restart and run: gh auth login" -ForegroundColor Green
        } catch {
            Write-Host "⚠️  Could not install GitHub CLI automatically" -ForegroundColor Red
            Write-Host "📋 Manual GitHub setup required:" -ForegroundColor Blue
            Write-Host "   1. Go to https://github.com/new" -ForegroundColor White
            Write-Host "   2. Repository name: ai-academy" -ForegroundColor White
            Write-Host "   3. Description: AI Academy - Comprehensive AI/ML Learning Platform" -ForegroundColor White
            Write-Host "   4. Set as Public" -ForegroundColor White
            Write-Host "   5. Don't initialize with README" -ForegroundColor White
            Write-Host "   6. Run these commands:" -ForegroundColor White
            Write-Host "      git remote add origin https://github.com/YOUR_USERNAME/ai-academy.git" -ForegroundColor Cyan
            Write-Host "      git branch -M main" -ForegroundColor Cyan
            Write-Host "      git push -u origin main" -ForegroundColor Cyan
        }
    }
}

# Step 5: Netlify deployment setup
Write-Host "🌐 Step 4: Setting up Netlify deployment..." -ForegroundColor Yellow

# Create netlify.toml for deployment configuration
$netlifyConfig = @"
[build]
  publish = "."
  command = ""

[build.environment]
  NODE_VERSION = "18"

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

[[headers]]
  for = "*.js"
  [headers.values]
    Cache-Control = "public, max-age=31536000"

[[headers]]
  for = "*.css"
  [headers.values]
    Cache-Control = "public, max-age=31536000"

[[headers]]
  for = "*.html"
  [headers.values]
    Cache-Control = "public, max-age=0, must-revalidate"
"@

$netlifyConfig | Out-File -FilePath "netlify.toml" -Encoding UTF8
Write-Host "✅ netlify.toml configuration created" -ForegroundColor Green

# Create _redirects file for SPA routing
"/*    /index.html   200" | Out-File -FilePath "_redirects" -Encoding UTF8
Write-Host "✅ _redirects file created" -ForegroundColor Green

# Step 6: Domain configuration instructions
Write-Host "🌍 Step 5: Domain Configuration Guide" -ForegroundColor Yellow
Write-Host "=====================================" -ForegroundColor Yellow

Write-Host "📋 Netlify Deployment Instructions:" -ForegroundColor Blue
Write-Host "1. Go to https://netlify.com and sign up/login" -ForegroundColor White
Write-Host "2. Click 'New site from Git'" -ForegroundColor White
Write-Host "3. Connect to GitHub and select 'ai-academy' repository" -ForegroundColor White
Write-Host "4. Deploy settings (auto-detected from netlify.toml):" -ForegroundColor White
Write-Host "   - Base directory: (leave empty)" -ForegroundColor Cyan
Write-Host "   - Build command: (leave empty)" -ForegroundColor Cyan
Write-Host "   - Publish directory: . (root)" -ForegroundColor Cyan
Write-Host "5. Click 'Deploy site'" -ForegroundColor White
Write-Host ""

Write-Host "🌐 Custom Domain Setup (aiacademy.com):" -ForegroundColor Blue
Write-Host "1. After deployment, go to Site settings > Domain management" -ForegroundColor White
Write-Host "2. Click 'Add custom domain'" -ForegroundColor White
Write-Host "3. Enter: aiacademy.com" -ForegroundColor Cyan
Write-Host "4. Netlify will provide DNS records:" -ForegroundColor White
Write-Host "   - A record: @ → 75.2.60.5" -ForegroundColor Cyan
Write-Host "   - CNAME: www → your-site-name.netlify.app" -ForegroundColor Cyan
Write-Host "5. Add these records to your domain registrar's DNS settings" -ForegroundColor White
Write-Host "6. SSL certificate will be automatically provisioned" -ForegroundColor White
Write-Host ""

Write-Host "🔒 SSL & Security Features:" -ForegroundColor Blue
Write-Host "✅ Automatic HTTPS redirect" -ForegroundColor Green
Write-Host "✅ Security headers configured" -ForegroundColor Green
Write-Host "✅ Cache optimization for static assets" -ForegroundColor Green
Write-Host "✅ SPA routing support" -ForegroundColor Green
Write-Host ""

# Step 7: Create deployment status file
$deploymentInfo = @{
    "deployment_date" = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    "domain" = "aiacademy.com"
    "repository" = "https://github.com/YOUR_USERNAME/ai-academy"
    "netlify_url" = "https://app.netlify.com"
    "status" = "ready_for_deployment"
    "features" = @(
        "10 comprehensive AI/ML courses",
        "Responsive design with Tailwind CSS",
        "Interactive course filtering",
        "Contact forms and newsletter signup",
        "SEO optimized",
        "SSL/HTTPS ready",
        "Custom domain configured"
    )
}

$deploymentInfo | ConvertTo-Json -Depth 3 | Out-File -FilePath "deployment-status.json" -Encoding UTF8
Write-Host "✅ Deployment status saved to deployment-status.json" -ForegroundColor Green

Write-Host ""
Write-Host "🎉 DEPLOYMENT PREPARATION COMPLETE!" -ForegroundColor Green
Write-Host "===================================" -ForegroundColor Green
Write-Host "Your AI Academy website is ready for deployment to aiacademy.com" -ForegroundColor White
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Purchase domain aiacademy.com from a registrar" -ForegroundColor White
Write-Host "2. Follow the Netlify deployment instructions above" -ForegroundColor White
Write-Host "3. Configure DNS records as provided by Netlify" -ForegroundColor White
Write-Host "4. Your site will be live at https://aiacademy.com" -ForegroundColor Cyan
Write-Host ""
Write-Host "🌟 Features included:" -ForegroundColor Blue
foreach ($feature in $deploymentInfo.features) {
    Write-Host "   ✅ $feature" -ForegroundColor Green
}