# SKSSF ATHIPPALY UNIT – ഒരു വർഷത്തെ കുറി (One-Year Kuri Management Website)

SKSSF അത്തിപ്പള്ളി യൂണിറ്റിന്റെ **ഒരു വർഷത്തെ കുറി** പരിപൂർണ്ണമായും സൗജന്യമായി (**₹0 ബജറ്റ്**) കൈകാര്യം ചെയ്യുന്നതിനായുള്ള വെബ്സൈറ്റ്.  
Built with **HTML5, CSS3, JavaScript, Google Apps Script, and Google Sheets**.

---

## Project Structure

```text
sk/
├── index.html                  # Public Home Page (ഒരു വർഷത്തെ കുറി)
├── winners.html                # Public Winner History Page (മുൻ മാസങ്ങളിലെ വിജയികൾ)
├── admin.html                  # Secure Admin Login & Management Dashboard
├── assets/
│   └── skssf-flag.svg          # SKSSF Flag (#0754B8, #FFFFFF, #07853F); drop skssf-flag.png here to override
├── css/
│   └── styles.css              # Flag-inspired design system, responsive mobile UI & print/PDF styles
├── js/
│   ├── config.js               # Public configuration & APPS_SCRIPT_URL
│   ├── api.js                  # Google Apps Script REST client (CORS-safe POST + GET)
│   ├── ui.js                   # Escaping, formatting, confirmation modals, CSV BOM export
│   ├── public-home.js          # Public homepage logic
│   ├── winners-page.js         # Winner history page logic
│   └── admin.js                # Admin dashboard, members, payments, lucky draw, reports & settings
├── backend/
│   ├── Code.gs                 # Google Apps Script API (auth, locking, validation, draw, audit)
│   ├── SetupDatabase.gs        # 6-sheet database initializer & salted SHA-256 admin provisioning
│   └── appsscript.json         # Apps Script manifest (Asia/Kolkata, V8)
└── README.md
```

---

## Using Your Exact SKSSF Flag Image

The website uses `assets/skssf-flag.png` first and automatically falls back to `assets/skssf-flag.svg` (which uses the exact `#0754B8` Blue, `#FFFFFF` White, and `#07853F` Green palette).  
To display your unit's exact flag image file, simply save it as:
`assets/skssf-flag.png`

---

## 1. Creating the Google Sheets Database

1. Open [Google Sheets](https://sheets.google.com) with your unit's Google account and create a **New Blank Spreadsheet**.
2. Name it: `SKSSF Athippaly Unit - Oru Varshathe Kuri DB`.
3. Note: Do **not** manually rename or delete sheet headers once created — the setup script creates all **6 required sheets** automatically:
   1. `Members`
   2. `Payments`
   3. `DrawHistory`
   4. `Admins`
   5. `Settings`
   6. `AuditLogs`

---

## 2. Configuring Google Apps Script

1. Inside your Google Sheet, click **Extensions → Apps Script**.
2. In the Apps Script editor:
   - Replace the default `Code.gs` contents with [`backend/Code.gs`](backend/Code.gs).
   - Click **+** next to **Files → Script**, name it `SetupDatabase`, and paste [`backend/SetupDatabase.gs`](backend/SetupDatabase.gs).
   - Click **Project Settings (⚙️)** → check **"Show 'appsscript.json' manifest file in editor"** → replace `appsscript.json` with [`backend/appsscript.json`](backend/appsscript.json).
3. Click **Save** (`Ctrl+S`).
4. In the top toolbar dropdown, select **`setupDatabase`** and click **Run**.
5. Grant the requested Google Sheets permissions when prompted (click *Advanced → Go to ... (unsafe)* for your own personal Apps Script project).
6. Refresh your Google Sheet — you will see all 6 formatted sheets (`Members`, `Payments`, `DrawHistory`, `Admins`, `Settings`, `AuditLogs`) and a custom menu **`SKSSF Kuri Database`** at the top of Google Sheets!

---

## 3. Setting the Admin Password Securely

**Never store admin passwords inside frontend JavaScript (`js/config.js`) or anywhere in public GitHub repositories.**

Choose either method to create your admin account (stored as an iterated salted SHA-256 hash inside the `Admins` sheet):

### Method A: From Google Sheets Menu (Recommended)
1. Reload your Google Sheet.
2. Click the top menu **SKSSF Kuri Database → 2. Create / Update Admin Password**.
3. Enter your admin username (e.g., `admin`) and a strong password (minimum 8 characters).

### Method B: From Apps Script Editor
1. Temporarily run a helper call or execute `createOrUpdateAdmin('admin', 'YOUR_STRONG_PASSWORD', 'SKSSF Unit Admin', 'SUPER_ADMIN')` in a one-time scratch function inside Apps Script, then **delete the password from the scratch function** immediately after running it.

> **Password Policy:** Minimum 8 characters. After logging into `admin.html`, you can also change your password anytime under **ക്രമീകരണങ്ങൾ & ലോഗ് (Settings & Audit Logs)**.

---

## 4. Deploying the Backend & Connecting Frontend

### Deploy Google Apps Script as a Web App
1. In the Apps Script editor, click **Deploy → New deployment**.
2. Click the gear icon next to *Select type* and choose **Web app**.
3. Configure:
   - **Description:** `SKSSF Kuri Backend v1`
   - **Execute as:** **Me** (your Google account that owns the Sheet)
   - **Who has access:** **Anyone** *(required so public visitors and the frontend can reach the API; admin endpoints are still strictly protected by backend session tokens!)*
4. Click **Deploy** and copy the **Web app URL** (`https://script.google.com/macros/s/.../exec`).

> **Important:** Whenever you edit `.gs` code in the future, always create a **New version** under *Deploy → Manage deployments → Edit (pencil) → Version: New version* so the live URL serves your updated code.

### Connect Frontend (`js/config.js`)
1. Open [`js/config.js`](js/config.js).
2. Paste your Web app URL into `APPS_SCRIPT_URL`:
   ```js
   APPS_SCRIPT_URL: 'https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec',
   ```
3. Save `js/config.js`.

---

## 5. Deploying Online from Your Private GitHub Repository (₹0 Cost)

Your repository includes both a **zero-dependency Node.js full-stack backend** (`backend/node-server.js` + `render.yaml` + `api/index.js`) and the **Google Apps Script backend** (`backend/Code.gs`).

### Option 1: Render (Recommended — Keeps GitHub Repo Private + Runs Live Backend)
1. Push your code to your GitHub repository (`SKSSF-ATHIPPALY-UNIT`).
2. Sign in to [Render](https://render.com) with GitHub and click **New → Web Service** (or **Blueprint** using `render.yaml`).
3. Select your repo `SKSSF-ATHIPPALY-UNIT`:
   - **Runtime:** `Node`
   - **Build Command:** *(leave empty)*
   - **Start Command:** `node backend/node-server.js`
   - **Health Check Path:** `/healthz`
4. Under **Environment Variables**, set:
   - `ADMIN_USERNAME` (e.g. `admin`)
   - `ADMIN_PASSWORD` (strong password for initial database setup)
   - *(Important for Free Tier Persistence)*: Render's free web service filesystem resets on sleep/redeploy unless you attach a Render Disk (`DATA_DIR=/var/data`) **or** connect a free [Upstash Redis](https://upstash.com) database (`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`) **or** paste your Google Apps Script URL into `js/config.js`.

### Option 2: Vercel / Cloudflare Pages (Private GitHub Repo)
- **Vercel:** Import the Private repo in [Vercel](https://vercel.com); `vercel.json` routes `/api` to `api/index.js`. Set `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` (or `APPS_SCRIPT_URL` in `js/config.js`) for permanent database storage across serverless invocations.
- **Cloudflare Pages:** Connect the Private repo with build command empty and output directory `/`, paired with your deployed Google Apps Script URL in `js/config.js`.
- **GitHub Pages:** Requires making the repository **Public** (*Settings → Pages → `main` / `/root`*), paired with `APPS_SCRIPT_URL` in `js/config.js`.

---

## 6. Using the Admin Dashboard

1. Open `admin.html` and sign in with your admin username and password.
2. **ഡാഷ്‌ബോർഡ് (Overview):** View total members, total collected ₹, pending payments, current month summary, draws completed (`X / 12`), and quick action buttons.
3. **അംഗങ്ങൾ (Members):** Add members (auto-generated or custom unique ID, unlimited members), edit details, search by name/ID/phone, export CSV, or delete with confirmation.
4. **മാസാന്ത അടവുകൾ (Payments):** Select any month `1–12`, mark members `PAID` (green) or `PENDING` (red) with amount, payment date, and reference/notes. Automatically generates **PAID MEMBERS LIST**, **PENDING MEMBERS LIST**, and **Monthly Payment History**.
5. **നറുക്കെടുപ്പ് (Lucky Draw):**
   - Select the month (`1–12`).
   - Verify or configure the eligibility rule (`PAID_ONLY` vs `ALL_MEMBERS`) before starting.
   - Click **Start Draw** — the backend verifies no draw already exists for that month, locks the sheet, randomly selects a winner on the server, saves to `DrawHistory` + `AuditLogs`, and reveals the winner with animation.
   - Completed draws cannot be duplicated or secretly edited. Only an authorized admin can explicitly **Reset Draw** by providing a mandatory reason (logged permanently in `DrawHistory` & `AuditLogs`).
6. **റിപ്പോർട്ടുകൾ (Reports):** Generate monthly reports with Print/Save as PDF and UTF-8 CSV download (Malayalam compatible in Excel).
7. **ക്രമീകരണങ്ങൾ & ലോഗ് (Settings & Audit Logs):** Customize unit name, monthly amount, active month (`1–12`), 12 custom Malayalam month labels, contact info, public member-name visibility, change admin password, and inspect the audit trail.

---

## Free-Tier (₹0 Budget) Limitations to Know

1. **Google Apps Script Quotas (Free Gmail Account):**
   - Maximum ~20,000 `UrlFetch`/trigger/execution calls and ~90 minutes total script runtime per day; up to 30 concurrent executions at once. More than sufficient for a local unit kuri (hundreds of members and daily visits), though high traffic spikes from thousands of simultaneous visitors could briefly queue requests.
2. **Latency (~0.8s – 2.5s per API request):**
   - Google Apps Script cold starts take ~1–2 seconds compared to paid dedicated cloud servers.
3. **Google Sheets Row & Read Speed:**
   - Supports thousands of members smoothly, though Sheets is not meant for tens of thousands of simultaneous writes per minute. `LockService` serializes admin writes cleanly so concurrent edits don't overwrite each other.
4. **Static Hosting Bandwidth:**
   - Free tiers on GitHub Pages / Cloudflare Pages / Netlify have generous soft limits (e.g., 100 GB/month on GitHub Pages & Netlify, unlimited bandwidth on Cloudflare Pages for static assets), more than enough for unit usage.
