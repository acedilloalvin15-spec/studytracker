# Upload guide: Study Tracker update

## What changed
Your GitHub copy (`main`) is already half-updated: `app/layout.tsx` and `app/globals.css`
already use a splash screen, but `components/splash-screen.tsx` and the `public/brand/`
images were never uploaded. So the build on GitHub/Vercel is currently BROKEN
(`Module not found: @/components/splash-screen`). Uploading these files fixes it.

## Files to upload (20 files, all inside `studytrack-complete/studytrack/`)

### New files (11)
- components/splash-screen.tsx  (REQUIRED: fixes the broken build)
- public/icon-32.png
- public/brand/logo-mark.png
- public/brand/logo-mark-dark.png
- public/brand/logo-wordmark.png
- public/brand/logo-wordmark-dark.png
- public/brand/logo-full.png  (not referenced by code yet; optional)
- public/brand/splash-pencil.png
- public/brand/splash-shadow.png
- public/brand/splash-wordmark.png
- public/brand/splash-year.png

### Modified files (9)
- components/logo.tsx  (text "Study Pulse" -> image logo "Study Tracker")
- public/sw.js  (renamed to Study Tracker, cache VERSION v2 -> v3 so devices refresh old icons)
- public/icon.svg
- public/icon-192.png
- public/icon-512.png
- public/icon-maskable-512.png
- public/icon-light-32x32.png
- public/icon-dark-32x32.png
- public/apple-icon.png

Everything else is identical in both folders. Do NOT re-upload it.

## How to upload (website, no Git needed)
1. Open your repo on github.com and go to `studytrack-complete/studytrack/`.
2. For each folder below, click Add file > Upload files, drag the matching files from this
   package (same folder names), then Commit changes:
   - `components/`  -> splash-screen.tsx, logo.tsx
   - `public/`      -> sw.js, icon.svg, icon-32.png, icon-192.png, icon-512.png,
                        icon-maskable-512.png, icon-light-32x32.png, icon-dark-32x32.png, apple-icon.png
   - `public/brand/` (new folder) -> all 9 images. Easiest: open `public/`, Add file >
     Upload files, drag the whole `brand` folder in.
   Files with the same name are replaced automatically.
3. Commit message example: `Add new Study Tracker logo, splash screen and icons`.

## How to upload (Git command line)
Copy this package's `studytrack-complete` folder over your local repo root (merge/overwrite), then:
```
git add .
git commit -m "Add new Study Tracker logo, splash screen and icons"
git push
```

## After uploading
1. Vercel redeploys automatically; check the deployment is green.
2. Open the site, hard refresh (Ctrl+Shift+R). You should see the splash animation once
   per session and the new logo in the header.
3. Installed PWA: the service worker bump to v3 refreshes cached icons. If the old icon
   persists, uninstall and reinstall the PWA (home-screen icons are cached by the OS).
4. Note: the Android APK in `public/` still contains the old icon; rebuild it separately
   if you want the new icon there.
