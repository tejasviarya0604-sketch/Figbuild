# GitHub Pages Deployment Guide

This guide will help you deploy the Figma vs Build Comparison Tool to GitHub Pages.

## 📋 Prerequisites

- GitHub account
- Git installed on your computer
- The Figbuild project files

## 🚀 Quick Deployment Steps

### 1. Create GitHub Repository

1. Go to [GitHub.com](https://github.com)
2. Click the "+" icon → "New repository"
3. Name it `figbuild` (or your preferred name)
4. Make it **Public** (required for free GitHub Pages)
5. Don't initialize with README (we already have one)
6. Click "Create repository"

### 2. Upload Your Files

**Option A: Using Git (Recommended)**

```bash
# Navigate to your project folder
cd "C:\Users\tejasviarya\Downloads\Figbuild"

# Initialize git repository
git init

# Add all files
git add .

# Make initial commit
git commit -m "Initial commit - Figma vs Build Comparison Tool"

# Add your GitHub repository as origin
git remote add origin https://github.com/YOURUSERNAME/figbuild.git

# Push to GitHub
git push -u origin main
```

**Option B: Using GitHub Web Interface**

1. Go to your new repository
2. Click "uploading an existing file"
3. Drag and drop all your files:
   - `index.html`
   - `styles.css`
   - `app.js`
   - `simpleAnalysis.js`
   - `comparisonView.js`
   - `reportGenerator.js`
   - `README.md`
4. Commit the files

### 3. Enable GitHub Pages

1. Go to your repository on GitHub
2. Click "Settings" tab
3. Scroll down to "Pages" in the left sidebar
4. Under "Source", select "Deploy from a branch"
5. Choose "main" branch
6. Select "/ (root)" folder
7. Click "Save"

### 4. Access Your Website

- Your tool will be live at: `https://YOURUSERNAME.github.io/figbuild/`
- It may take 5-10 minutes to become available
- GitHub will show you the URL in the Pages settings

## ✅ Verification Checklist

After deployment, verify these features work:

- [ ] Page loads correctly
- [ ] Both upload areas work
- [ ] Drag & drop functions
- [ ] File validation messages appear
- [ ] Images preview correctly
- [ ] Comparison starts without errors
- [ ] Side-by-side view works
- [ ] Overlay mode functions
- [ ] Overlay controls (scale, position, opacity) work
- [ ] Reports generate correctly
- [ ] Responsive design works on mobile

## 🔧 Troubleshooting

### Common Issues

**Website not loading:**
- Wait 10 minutes after enabling Pages
- Check that repository is public
- Ensure `index.html` is in root folder

**404 Error:**
- Verify the URL format: `https://username.github.io/repository-name/`
- Check repository name matches URL
- Ensure files were committed to main branch

**Tool not working:**
- Check browser console for JavaScript errors
- Verify all files were uploaded correctly
- Test in different browsers

**Images not uploading:**
- Check if you're using HTTPS (some browsers block file operations on HTTP)
- Try a different image format
- Ensure file size is under 10MB

## 🎨 Customization for Your Brand

### Update Repository Name
1. Go to repository Settings
2. Scroll to "Repository name"
3. Change name (URL will update automatically)

### Customize Colors
Edit `styles.css` and update the CSS variables:

```css
:root {
    --primary-color: #your-color;
    --secondary-color: #your-color;
}
```

### Update Meta Tags
Edit `index.html` and update:
- Page title
- Meta description
- Open Graph tags
- Your contact information

## 📊 Analytics (Optional)

Add Google Analytics to track usage:

1. Get Google Analytics tracking code
2. Add to `index.html` before `</head>`:

```html
<!-- Google Analytics -->
<script async src="https://www.googletagmanager.com/gtag/js?id=GA_TRACKING_ID"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'GA_TRACKING_ID');
</script>
```

## 🔒 Security Notes

- Never commit sensitive data
- All processing happens client-side (images never leave the browser)
- No server-side storage or data collection
- Safe to use with confidential designs

## 🚀 Performance Optimization

For better performance:

1. **Compress Images**: Use smaller file sizes when possible
2. **Browser Caching**: GitHub Pages automatically handles this
3. **CDN**: GitHub Pages uses a global CDN

## 📱 Mobile Testing

Test on various devices:
- iPhone Safari
- Android Chrome
- iPad Safari
- Various screen sizes

## 🆕 Future Updates

To update your deployed tool:

```bash
# Make changes to your files
# Then commit and push
git add .
git commit -m "Update description"
git push origin main
```

Changes will be live within 5-10 minutes.

## 📞 Need Help?

- [GitHub Pages Documentation](https://docs.github.com/en/pages)
- [Git Documentation](https://git-scm.com/doc)
- Check repository Issues for common problems

---

🎉 **Congratulations!** Your Figma vs Build Comparison Tool is now live on the web!