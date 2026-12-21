# Penelope: Voices and Verses — Live Cloudflare Backend

Instant live updates for everyone worldwide — **zero GitHub re-uploading** after editing on the website!

## One-Time Setup (3 Minutes, 100% Free)

### Step 1: Create a Free KV Database in Cloudflare
1. Open Cloudflare Dashboard → left sidebar → **Storage & databases** → **KV**.
2. Click **Create a namespace**, name it `PENELOPE_KV`, and click **Add**.
3. Copy the **Namespace ID** (a 32-character code shown next to `PENELOPE_KV`).

### Step 2: Paste Your KV ID into `wrangler.jsonc`
1. Open `wrangler.jsonc` and replace `REPLACE_WITH_YOUR_KV_ID` with the ID you copied.

### Step 3: Upload All Files to GitHub
1. Upload `index.html`, `worker.js`, `wrangler.jsonc`, `_headers`, `.gitignore`, and `README.md` to your **`penelope-github`** repo on GitHub (replace old files; make sure `_redirects` is **deleted**).
2. Cloudflare will automatically deploy!

### Step 4: Set Your Private Team Admin PIN
1. In Cloudflare Dashboard → **Workers & Pages** → click **`penelope-github`** → **Settings** → **Variables and Secrets**.
2. Add a **Secret**:
   - Name: `ADMIN_PIN`
   - Value: *(any strong password/PIN your team shares)*
3. Click **Deploy**.

*(If you haven't set `ADMIN_PIN` yet, the temporary default PIN is `penelope2026` — change it right away once live!)*

## How Editing Works Now
- Click **Customize** on your live site → enter your Team Admin PIN once.
- Every change (**Publish / Edit / Delete work**, **Slideshow**, **Monthly Theme**, **Book Club pick**, **Custom Sections**, **Site Identity**) saves straight to Cloudflare KV and appears **instantly for every visitor worldwide**.
- Public forms (**Submissions**, **Volunteers**, **Book Club Join**, **Discussion**, **Poll Vote**) also sync live to your **Customize → Inbox** automatically!
