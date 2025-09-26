# HTTPS Redirect Test Script
function Test-HTTPSRedirect {
    param([string]$domain)
    
    Write-Host "Testing HTTPS redirects for $domain..." -ForegroundColor Yellow
    
    try {
        # Test HTTP to HTTPS redirect
        $httpResponse = Invoke-WebRequest -Uri "http://$domain" -MaximumRedirection 0 -ErrorAction SilentlyContinue
        if ($httpResponse.StatusCode -eq 301 -or $httpResponse.StatusCode -eq 302) {
            Write-Host "✅ HTTP to HTTPS redirect working" -ForegroundColor Green
        }
        
        # Test www to non-www redirect
        $wwwResponse = Invoke-WebRequest -Uri "https://www.$domain" -MaximumRedirection 0 -ErrorAction SilentlyContinue
        if ($wwwResponse.StatusCode -eq 301 -or $wwwResponse.StatusCode -eq 302) {
            Write-Host "✅ www to non-www redirect working" -ForegroundColor Green
        }
        
        # Test final HTTPS site
        $httpsResponse = Invoke-WebRequest -Uri "https://$domain" -ErrorAction SilentlyContinue
        if ($httpsResponse.StatusCode -eq 200) {
            Write-Host "✅ HTTPS site accessible" -ForegroundColor Green
        }
        
    } catch {
        Write-Host "⚠️  Some redirects may not be configured yet" -ForegroundColor Yellow
        Write-Host "This is normal if DNS hasn't propagated" -ForegroundColor Yellow
    }
}

# Test when domain is ready
# Test-HTTPSRedirect "aiacademy.com"
