# UpSource — Candidate Vault

Internal recruitment tool for Posterity. Saves opened Naukri CV/profile pages into a shared candidate database with automatic deduplication, search, export, and audit logs.

## Tech Stack

- **Frontend + API:** Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Database:** MongoDB + Mongoose
- **Auth:** NextAuth.js (credentials, JWT, `@posterity.in` domain lock)
- **Browser Extension:** Chrome Manifest V3

---

## Quick Start

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- npm or yarn

### 1. Install dependencies

```bash
cd upsource
npm install
cp .env.example .env.local
# Edit .env.local with your MongoDB URI + admin credentials
npm run seed
npm run dev
# Open http://localhost:3000
```

---

## Chrome Extension Setup

### Install (Development)

1. Open Chrome → `chrome://extensions/`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select the `extension/` folder

### Configure

1. Click the UpSource extension icon
2. Click ⚙️ Settings
3. Set server URL (default: `http://localhost:3000`)

### Usage

1. Login to UpSource in Chrome
2. Open a candidate profile on Naukri (resdex.naukri.com)
3. Click the UpSource extension icon
4. Preview extracted data
5. Click **Save to UpSource**
6. Duplicate check runs automatically

### Updating Naukri Selectors

If Naukri changes their page structure:

1. Open `extension/config.js`
2. Right-click the field on Naukri → Inspect
3. Find the CSS selector
4. Update the corresponding selector array
5. Reload extension in `chrome://extensions/`

---

## Project Structure

```
upsource/
├── src/
│   ├── app/
│   │   ├── api/              # API routes
│   │   │   ├── auth/         # Login, register
│   │   │   ├── candidates/   # CRUD, search, capture, export
│   │   │   ├── resumes/      # Upload, download
│   │   │   ├── dashboard/    # Stats aggregation
│   │   │   └── admin/        # Users, activity logs
│   │   ├── login/            # Login page
│   │   ├── dashboard/        # Dashboard
│   │   ├── candidates/       # Search, add, detail
│   │   ├── duplicates/       # Duplicate review
│   │   ├── export/           # CSV export
│   │   └── admin/            # User management, logs
│   ├── components/
│   │   └── layout/           # Sidebar, Header, AppShell
│   ├── lib/                  # DB, auth, dedupe, hash, activity
│   ├── models/               # Mongoose schemas
│   └── types/                # TypeScript types
├── extension/                # Chrome extension
│   ├── manifest.json
│   ├── config.js             # Configurable Naukri selectors
│   ├── content.js            # Page scraper
│   ├── background.js         # API communication
│   ├── popup.html/css/js     # Extension popup UI
│   └── icons/
└── uploads/                  # Resume file storage
```

---

## Key Features

### Deduplication (6-step cascade)

1. **Email match** — exact (normalized)
2. **Mobile match** — normalized (strips +91, spaces, dashes)
3. **Resume hash** — SHA-256 of file content
4. **Source URL** — same Naukri profile URL
5. **Name + Employer** — possible duplicate (flagged for review)
6. **Name + Location** — possible duplicate (flagged for review)

### User Roles

| Feature | Recruiter | Admin |
|---------|-----------|-------|
| Search candidates | ✅ | ✅ |
| Add candidates | ✅ | ✅ |
| Edit candidates | ✅ | ✅ |
| Delete candidates | ❌ | ✅ |
| Export CSV | ✅ | ✅ |
| Manage users | ❌ | ✅ |
| View activity logs | ❌ | ✅ |

### API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create user (admin) |
| GET/POST | `/api/candidates` | List/search + create |
| GET/PUT/DELETE | `/api/candidates/[id]` | Single candidate |
| POST | `/api/candidates/capture` | Extension capture |
| POST | `/api/candidates/dedupe` | Dedupe check only |
| GET | `/api/candidates/export` | CSV export |
| POST | `/api/resumes/upload` | Upload resume |
| GET | `/api/resumes/[id]` | Download resume |
| GET | `/api/dashboard/stats` | Dashboard data |
| GET | `/api/admin/users` | List users |
| PUT | `/api/admin/users/[id]` | Update user |
| GET | `/api/admin/activity-logs` | Activity logs |

---

## Production Deployment

### Build

```bash
npm run build
npm start
```

### Environment Variables (Production)

```
MONGODB_URI=mongodb+srv://...
NEXTAUTH_SECRET=<strong-random-secret>
NEXTAUTH_URL=https://upsource.yourdomain.com
ALLOWED_EMAIL_DOMAINS=posterity.in
UPLOAD_DIR=/var/uploads/upsource
```

### Extension (Production)

Update `extension/config.js`:
```js
serverUrl: 'https://upsource.yourdomain.com'
```

Then re-load or distribute the extension to your team.

---

## Extension Icons

Generate 16×16, 32×32, 48×48, and 128×128 PNG icons and place them in `extension/icons/`. A simple blue lightning bolt on white background works well (matching the UpSource logo).

---

## License

Internal use only — Posterity.
