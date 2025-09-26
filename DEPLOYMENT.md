# AI Academy - Deployment Guide

## Free Domain & Hosting Setup

### Option 1: Netlify (Recommended)
1. **Create GitHub Repository**
   - Push your code to GitHub
   - Make sure the `client` folder contains your React app

2. **Deploy to Netlify**
   - Go to [netlify.com](https://netlify.com)
   - Sign up with GitHub
   - Click "New site from Git"
   - Select your repository
   - Set build settings:
     - Build command: `npm run build`
     - Publish directory: `client/dist`
     - Base directory: `client`

3. **Free Domain**
   - Your site will get a free domain: `yoursite.netlify.app`
   - You can customize the subdomain in site settings

### Option 2: Vercel
1. **Deploy to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Sign up with GitHub
   - Import your repository
   - Set root directory to `client`
   - Vercel will auto-detect React settings

2. **Free Domain**
   - Your site will get: `yoursite.vercel.app`

### Option 3: GitHub Pages
1. **Setup GitHub Actions**
   - Create `.github/workflows/deploy.yml` in your repo
   - Configure to build and deploy to gh-pages branch

2. **Free Domain**
   - Your site will be: `username.github.io/repository-name`

## Build Configuration
- ✅ Netlify config file created (`netlify.toml`)
- ✅ Optimized Vite build settings
- ✅ Proper routing for SPA
- ✅ Asset optimization and caching

## Pre-deployment Checklist
- [x] Production build works (`npm run build`)
- [x] All dependencies installed
- [x] No TypeScript errors
- [x] Netlify configuration ready
- [x] Git ignore file configured

## Next Steps
1. Push code to GitHub
2. Connect to Netlify/Vercel
3. Deploy automatically
4. Get your free domain!

Your AI Academy website is ready for deployment! 🚀