# Quick Start Guide - AI Academy

## 🚀 Immediate Next Steps

### 1. Domain Purchase (5 minutes)
- Go to your preferred registrar (Namecheap, GoDaddy, etc.)
- Purchase: **aiacademy.com**
- Cost: ~-15/year

### 2. Netlify Deployment (10 minutes)
1. Go to [netlify.com](https://netlify.com)
2. Sign up/login with GitHub
3. Click "New site from Git"
4. Connect your GitHub repository
5. Deploy settings:
   - Build command: (leave empty)
   - Publish directory: (leave empty - root)
6. Click "Deploy site"

### 3. Custom Domain Setup (5 minutes)
1. In Netlify dashboard → Site settings → Domain management
2. Click "Add custom domain"
3. Enter: **aiacademy.com**
4. Follow DNS configuration instructions

### 4. DNS Configuration (15 minutes)
Add these records to your domain registrar:

**A Records:**
- Name: @ (root)
- Value: 75.2.60.5
- TTL: 3600

**CNAME Records:**
- Name: www
- Value: aiacademy.com
- TTL: 3600

### 5. SSL Certificate (Automatic)
- Netlify will automatically provision SSL
- Usually takes 5-10 minutes after DNS propagation
- No action required on your part

### 6. Verification (5 minutes)
Run these commands after DNS propagates:
`powershell
.\test-https.ps1
.\test-security-headers.ps1
`

## 🎯 Total Time: ~40 minutes
## 💰 Total Cost: ~-15 (domain only)

## 📞 Need Help?
- Netlify Support: [support.netlify.com](https://support.netlify.com)
- DNS Help: Check registrar documentation
- Technical Issues: Review DEPLOYMENT-SUMMARY.md

**Your website will be live at: https://aiacademy.com** 🎉
