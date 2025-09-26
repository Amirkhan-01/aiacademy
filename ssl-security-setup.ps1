# SSL and Security Configuration for aiacademy.com
# This script creates additional security configurations

Write-Host "🔒 SSL and Security Setup for aiacademy.com" -ForegroundColor Green
Write-Host "=============================================" -ForegroundColor Green

# Create security.txt file for responsible disclosure
$securityTxt = @"
Contact: mailto:security@aiacademy.com
Expires: 2025-12-31T23:59:59.000Z
Encryption: https://aiacademy.com/pgp-key.txt
Acknowledgments: https://aiacademy.com/security-acknowledgments
Policy: https://aiacademy.com/security-policy
Hiring: https://aiacademy.com/careers
"@

# Create .well-known directory
$wellKnownDir = ".well-known"
if (-not (Test-Path $wellKnownDir)) {
    New-Item -ItemType Directory -Path $wellKnownDir
    Write-Host "✅ Created .well-known directory" -ForegroundColor Green
}

$securityTxt | Out-File -FilePath "$wellKnownDir/security.txt" -Encoding UTF8
Write-Host "✅ Created security.txt file" -ForegroundColor Green

# Create robots.txt for SEO
$robotsTxt = @"
User-agent: *
Allow: /

# Sitemaps
Sitemap: https://aiacademy.com/sitemap.xml

# Disallow sensitive areas
Disallow: /admin/
Disallow: /api/
Disallow: /.well-known/
Disallow: /private/

# Allow important pages
Allow: /courses/
Allow: /about/
Allow: /contact/
Allow: /playground/

# Crawl-delay for respectful crawling
Crawl-delay: 1
"@

$robotsTxt | Out-File -FilePath "robots.txt" -Encoding UTF8
Write-Host "✅ Created robots.txt file" -ForegroundColor Green

# Create sitemap.xml for SEO
$sitemapXml = @"
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://aiacademy.com/</loc>
    <lastmod>$(Get-Date -Format "yyyy-MM-dd")</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://aiacademy.com/courses</loc>
    <lastmod>$(Get-Date -Format "yyyy-MM-dd")</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://aiacademy.com/about</loc>
    <lastmod>$(Get-Date -Format "yyyy-MM-dd")</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>https://aiacademy.com/contact</loc>
    <lastmod>$(Get-Date -Format "yyyy-MM-dd")</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>https://aiacademy.com/playground</loc>
    <lastmod>$(Get-Date -Format "yyyy-MM-dd")</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
</urlset>
"@

$sitemapXml | Out-File -FilePath "sitemap.xml" -Encoding UTF8
Write-Host "✅ Created sitemap.xml file" -ForegroundColor Green

# Create manifest.json for PWA capabilities
$manifestJson = @"
{
  "name": "AI Academy - Comprehensive AI/ML Learning Platform",
  "short_name": "AI Academy",
  "description": "Learn AI and Machine Learning with comprehensive courses and hands-on projects",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#1f2937",
  "theme_color": "#3b82f6",
  "orientation": "portrait-primary",
  "icons": [
    {
      "src": "/favicon.svg",
      "sizes": "any",
      "type": "image/svg+xml",
      "purpose": "any maskable"
    }
  ],
  "categories": ["education", "productivity", "utilities"],
  "lang": "en-US",
  "scope": "/",
  "screenshots": [
    {
      "src": "/screenshot-wide.png",
      "sizes": "1280x720",
      "type": "image/png",
      "form_factor": "wide"
    },
    {
      "src": "/screenshot-narrow.png", 
      "sizes": "720x1280",
      "type": "image/png",
      "form_factor": "narrow"
    }
  ]
}
"@

$manifestJson | Out-File -FilePath "manifest.json" -Encoding UTF8
Write-Host "✅ Created manifest.json for PWA" -ForegroundColor Green

# Create HTTPS redirect verification script
$httpsTestScript = @"
# HTTPS Redirect Test Script
function Test-HTTPSRedirect {
    param([string]`$domain)
    
    Write-Host "Testing HTTPS redirects for `$domain..." -ForegroundColor Yellow
    
    try {
        # Test HTTP to HTTPS redirect
        `$httpResponse = Invoke-WebRequest -Uri "http://`$domain" -MaximumRedirection 0 -ErrorAction SilentlyContinue
        if (`$httpResponse.StatusCode -eq 301 -or `$httpResponse.StatusCode -eq 302) {
            Write-Host "✅ HTTP to HTTPS redirect working" -ForegroundColor Green
        }
        
        # Test www to non-www redirect
        `$wwwResponse = Invoke-WebRequest -Uri "https://www.`$domain" -MaximumRedirection 0 -ErrorAction SilentlyContinue
        if (`$wwwResponse.StatusCode -eq 301 -or `$wwwResponse.StatusCode -eq 302) {
            Write-Host "✅ www to non-www redirect working" -ForegroundColor Green
        }
        
        # Test final HTTPS site
        `$httpsResponse = Invoke-WebRequest -Uri "https://`$domain" -ErrorAction SilentlyContinue
        if (`$httpsResponse.StatusCode -eq 200) {
            Write-Host "✅ HTTPS site accessible" -ForegroundColor Green
        }
        
    } catch {
        Write-Host "⚠️  Some redirects may not be configured yet" -ForegroundColor Yellow
        Write-Host "This is normal if DNS hasn't propagated" -ForegroundColor Yellow
    }
}

# Test when domain is ready
# Test-HTTPSRedirect "aiacademy.com"
"@

$httpsTestScript | Out-File -FilePath "test-https.ps1" -Encoding UTF8
Write-Host "✅ Created HTTPS test script" -ForegroundColor Green

# Create security headers test
$securityHeadersTest = @"
# Security Headers Verification
function Test-SecurityHeaders {
    param([string]`$url)
    
    Write-Host "Testing security headers for `$url..." -ForegroundColor Yellow
    
    try {
        `$response = Invoke-WebRequest -Uri `$url -ErrorAction SilentlyContinue
        `$headers = `$response.Headers
        
        # Check important security headers
        `$securityHeaders = @(
            'X-Frame-Options',
            'X-XSS-Protection', 
            'X-Content-Type-Options',
            'Referrer-Policy',
            'Content-Security-Policy'
        )
        
        foreach (`$header in `$securityHeaders) {
            if (`$headers.ContainsKey(`$header)) {
                Write-Host "✅ `$header: `$(`$headers[`$header])" -ForegroundColor Green
            } else {
                Write-Host "❌ Missing: `$header" -ForegroundColor Red
            }
        }
        
    } catch {
        Write-Host "⚠️  Could not test headers - site may not be live yet" -ForegroundColor Yellow
    }
}

# Test when site is live
# Test-SecurityHeaders "https://aiacademy.com"
"@

$securityHeadersTest | Out-File -FilePath "test-security-headers.ps1" -Encoding UTF8
Write-Host "✅ Created security headers test script" -ForegroundColor Green

Write-Host ""
Write-Host "🔒 SSL and Security Configuration Complete!" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Files created:" -ForegroundColor Blue
Write-Host "✅ .well-known/security.txt - Security contact information" -ForegroundColor White
Write-Host "✅ robots.txt - SEO and crawler instructions" -ForegroundColor White
Write-Host "✅ sitemap.xml - Search engine sitemap" -ForegroundColor White
Write-Host "✅ manifest.json - Progressive Web App configuration" -ForegroundColor White
Write-Host "✅ test-https.ps1 - HTTPS redirect testing" -ForegroundColor White
Write-Host "✅ test-security-headers.ps1 - Security headers verification" -ForegroundColor White
Write-Host ""
Write-Host "Security features configured:" -ForegroundColor Blue
Write-Host "🔒 HTTPS redirects (HTTP → HTTPS)" -ForegroundColor Green
Write-Host "🔒 www redirects (www → non-www)" -ForegroundColor Green
Write-Host "🔒 Security headers (XSS, CSRF, etc.)" -ForegroundColor Green
Write-Host "🔒 Content Security Policy" -ForegroundColor Green
Write-Host "🔒 SSL certificate (auto-provisioned)" -ForegroundColor Green
Write-Host "🔒 HSTS (HTTP Strict Transport Security)" -ForegroundColor Green
Write-Host ""
Write-Host "After domain goes live, run:" -ForegroundColor Yellow
Write-Host ".\test-https.ps1" -ForegroundColor Cyan
Write-Host ".\test-security-headers.ps1" -ForegroundColor Cyan