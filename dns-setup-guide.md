# DNS Configuration Guide for aiacademy.com

## 🌐 Domain Setup Instructions

### Step 1: Purchase Domain
1. Go to a domain registrar (recommended: Namecheap, GoDaddy, or Cloudflare)
2. Search for `aiacademy.com`
3. Purchase the domain (typically $10-15/year)

### Step 2: Netlify Deployment
1. **Deploy to Netlify:**
   - Go to [netlify.com](https://netlify.com)
   - Sign up/login with GitHub
   - Click "New site from Git"
   - Select your `ai-academy` repository
   - Deploy settings are auto-configured via `netlify.toml`
   - Click "Deploy site"

2. **Get your Netlify site URL:**
   - After deployment, note your temporary URL: `https://[random-name].netlify.app`

### Step 3: Configure Custom Domain in Netlify
1. In your Netlify dashboard, go to **Site settings**
2. Click **Domain management**
3. Click **Add custom domain**
4. Enter: `aiacademy.com`
5. Click **Verify**
6. Netlify will show you the required DNS records

### Step 4: DNS Records Configuration

#### Required DNS Records:
```
Type    Name    Value                           TTL
A       @       75.2.60.5                      3600
CNAME   www     [your-site-name].netlify.app   3600
```

#### For Cloudflare (Recommended):
1. Add your domain to Cloudflare
2. Update nameservers at your registrar to Cloudflare's
3. Add the DNS records above
4. Enable "Proxy status" (orange cloud) for both records
5. Set SSL/TLS mode to "Full (strict)"

#### For Other Registrars:
1. Login to your domain registrar's control panel
2. Find "DNS Management" or "DNS Settings"
3. Add the A record: `@` → `75.2.60.5`
4. Add the CNAME record: `www` → `[your-site-name].netlify.app`
5. Save changes

### Step 5: SSL Certificate (Automatic)
- Netlify automatically provisions SSL certificates
- This process takes 1-24 hours after DNS propagation
- Your site will be available at `https://aiacademy.com`

### Step 6: Verification
1. **Check DNS propagation:** Use [whatsmydns.net](https://whatsmydns.net)
2. **Test your site:** Visit `https://aiacademy.com`
3. **Verify SSL:** Check for the lock icon in browser

## 🔧 Advanced Configuration

### Email Setup (Optional)
For professional emails like `contact@aiacademy.com`:

#### Using Cloudflare Email Routing (Free):
1. In Cloudflare dashboard, go to Email → Email Routing
2. Enable Email Routing
3. Add destination email (your personal email)
4. Add custom addresses: `contact@aiacademy.com`, `support@aiacademy.com`

#### Using Google Workspace:
1. Sign up for Google Workspace
2. Verify domain ownership
3. Add MX records provided by Google

### Performance Optimization
- **CDN:** Automatically enabled via Netlify
- **Compression:** Enabled via `netlify.toml`
- **Caching:** Optimized headers configured
- **Security:** HTTPS redirect and security headers enabled

## 🚀 Deployment Checklist

- [ ] Domain purchased
- [ ] GitHub repository created
- [ ] Netlify site deployed
- [ ] Custom domain added to Netlify
- [ ] DNS records configured
- [ ] SSL certificate active
- [ ] Site accessible at https://aiacademy.com
- [ ] All redirects working (www → non-www)
- [ ] Contact forms functional
- [ ] Course filtering working
- [ ] Mobile responsiveness verified

## 📞 Support Resources

### DNS Propagation Check:
- [whatsmydns.net](https://whatsmydns.net)
- [dnschecker.org](https://dnschecker.org)

### SSL Certificate Check:
- [ssllabs.com/ssltest](https://www.ssllabs.com/ssltest/)

### Website Performance:
- [PageSpeed Insights](https://pagespeed.web.dev/)
- [GTmetrix](https://gtmetrix.com/)

### Troubleshooting:
1. **DNS not propagating:** Wait 24-48 hours, check TTL settings
2. **SSL not working:** Ensure DNS is fully propagated first
3. **Site not loading:** Check Netlify deployment logs
4. **404 errors:** Verify `_redirects` file is deployed

## 🎯 Expected Timeline
- **Domain purchase:** Immediate
- **Netlify deployment:** 2-5 minutes
- **DNS propagation:** 1-24 hours
- **SSL certificate:** 1-24 hours after DNS
- **Full functionality:** 24-48 hours maximum

Your AI Academy website will be live at **https://aiacademy.com** with:
✅ 10 comprehensive AI/ML courses
✅ Professional design and UX
✅ SSL security and HTTPS
✅ Mobile-responsive layout
✅ SEO optimization
✅ Fast global CDN delivery