# Penelope: Voices and Verses

Independent literary & cultural magazine — static single-file site ready for **Cloudflare Pages** via **GitHub**.

## Files Included
- `index.html` — Complete website (Home, Slideshow, Published Curations, Book Reviews, Book Club, Monthly Themes, About & Motive, Volunteers, Submissions, and Customize Studio).
- `_headers` — Security headers for Cloudflare Pages.
- `_redirects` — Fallback route rule for clean URLs.
- `.gitignore` — Keeps repo tidy.

## Deploy Free on Cloudflare Pages (5 Minutes)

### Step 1: Upload to GitHub
1. Create a free account at https://github.com if you don't have one.
2. Click **New repository**, name it `penelope-voices-and-verses`, keep it **Public** (or Private), and click **Create repository**.
3. Click **uploading an existing file**, drag all files from this folder (`index.html`, `_headers`, `_redirects`, `README.md`, `.gitignore`) directly into the browser, and click **Commit changes**.

### Step 2: Connect to Cloudflare Pages
1. Sign up / log in at https://dash.cloudflare.com.
2. In the left sidebar, go to **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select your GitHub account and choose the `penelope-voices-and-verses` repository.
4. Use these exact build settings:
   - **Framework preset:** `None`
   - **Build command:** *(leave blank)*
   - **Build output directory:** `/` *(or leave blank)*
5. Click **Save and Deploy**.

Within ~30 seconds, your site will be live at `https://penelope-voices-and-verses.pages.dev` (free HTTPS, unlimited bandwidth).

## How to Update Your Site Later
- **Quick edit:** Open the live site, click **Customize**, make your changes (slides, titles, photos, new sections, published pieces, monthly theme), then go to **Inbox & Export → Download `index.html`**.
- Go to your GitHub repo → click `index.html` → click the pencil icon (or **Add file → Upload files**) → replace `index.html` → **Commit changes**. Cloudflare Pages automatically rebuilds and updates your live site in ~20 seconds!

## Optional: Receiving Real Emails from Forms
The **Submissions**, **Volunteers**, and **Book Club** forms currently store entries inside your browser's local **Customize → Inbox**. To receive submissions directly by email on your live site, create a free form endpoint at https://formspree.io or embed a Google Form link.
