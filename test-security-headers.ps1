# Security Headers Verification
function Test-SecurityHeaders {
    param([string]$url)
    
    Write-Host "Testing security headers for $url..." -ForegroundColor Yellow
    
    try {
        $response = Invoke-WebRequest -Uri $url -ErrorAction SilentlyContinue
        $headers = $response.Headers
        
        # Check important security headers
        $securityHeaders = @(
            'X-Frame-Options',
            'X-XSS-Protection', 
            'X-Content-Type-Options',
            'Referrer-Policy',
            'Content-Security-Policy'
        )
        
        foreach ($header in $securityHeaders) {
            if ($headers.ContainsKey($header)) {
                Write-Host "✅ $header: $($headers[$header])" -ForegroundColor Green
            } else {
                Write-Host "❌ Missing: $header" -ForegroundColor Red
            }
        }
        
    } catch {
        Write-Host "⚠️  Could not test headers - site may not be live yet" -ForegroundColor Yellow
    }
}

# Test when site is live
# Test-SecurityHeaders "https://aiacademy.com"
