# Penelope — Independent Digital Literary Magazine

A responsive, editorial literary journal built on **Cloudflare Workers + Workers KV** (zero paid services or custom domain required).

## What's Inside

- `index.html` — The complete frontend (all 9 sections, Issues archive & full-issue reader, Research Papers, Book Club, private Submissions with manuscript upload, Volunteer form, About/Team, and PIN-protected Editorial Admin Dashboard).
- `worker.js` — Cloudflare Worker backend handling live data sync, public/private separation, file uploads/serving (covers, PDFs, private manuscripts up to 5 MB), and editorial authentication.
- `wrangler.jsonc` — Pre-configured for Worker name `penelope` and your `PENELOPE_KV` namespace (`50d703644a034ff9aea38e93e025c576`).
- `_headers` — Basic security headers.
- `.gitignore` — Keeps local Wrangler/Node files out of GitHub.

> **Important:** Do **not** add a `_redirects` file. SPA routing is already handled by `"not_found_handling": "single-page-application"` inside `wrangler.jsonc` (Wrangler v4 rejects `/* /index.html 200` in `_redirects`).

## Deploy to Cloudflare Workers

1. Replace the files in your GitHub repository (`kineticXD/penelope`) with all files from this folder.
2. Cloudflare Workers will automatically detect the push and deploy live to **`https://penelope.voicesandverses.workers.dev`**.
3. If prompted to verify bindings in the Cloudflare dashboard, confirm:
   - **KV Namespace Binding:** `PENELOPE_KV` → `50d703644a034ff9aea38e93e025c576`

## Admin Dashboard & PIN

- Click **Editorial Admin** in the top bar or footer to unlock the dashboard.
- **Default PIN:** `penelope2026`
- **To change the PIN later (recommended):**
  1. Open your `penelope` Worker in the Cloudflare dashboard.
  2. Go to **Settings → Variables and Secrets → Add**.
  3. Set Type to **Secret**, Name to `ADMIN_PIN`, and Value to your chosen PIN, then deploy.

## Managing Content

Everything saves instantly to Cloudflare KV and updates live for all readers:

- **Issues:** Create new issues (number, title, theme, publication date, cover image upload/URL, PDF upload/URL, editor's note, featured contributors, table of contents). Toggle draft/published or delete issues anytime.
- **Articles & Literary Works:** Add, edit, save as draft, preview, publish/unpublish, or delete works in **Poetry**, **Fiction**, **Non-fiction**, and **Research Papers** (with abstract, keywords, full paper, and PDF link/upload).
- **Book Club:** Manage the current monthly read, previous monthly reads, book reviews, reading recommendations, discussion prompts, and reader contributions.
- **Private Submissions & Volunteer Applications:** Reader submissions (including attached PDF/DOCX/TXT manuscripts up to 5 MB) and volunteer applications are stored privately in KV and **never appear publicly**. Editors can inspect them, download manuscripts, and promote submissions to drafts in the Admin Dashboard.
- **About & Team:** Edit the magazine's philosophy, editorial vision, mission, contact email, and team roster directly in the dashboard.

## File Uploads

- Supported in-dashboard uploads: cover images, issue/paper PDFs, and submission manuscripts up to **5 MB** each (stored in `PENELOPE_KV` and served via `/api/file/:id`).
- External image or PDF URLs are also supported.

## Preserving Your Existing Live Data

When you deploy this update over your existing `penelope` site, `worker.js` automatically reads your existing live data from `penelope_state_v1` in `PENELOPE_KV` (your published works, submissions, volunteer applications, and book club comments) and maps it into the new editorial format **without modifying or deleting `penelope_state_v1`**.

Your old data remains untouched in Cloudflare KV as a permanent backup. Once you save an edit inside **Editorial Admin**, the new format saves under `penelope_editorial_v1`.
