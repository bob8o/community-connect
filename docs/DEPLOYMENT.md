# Deployment — CommunityConnect

Backend: **Render** (web service + managed PostgreSQL)  
Frontend: **Vercel** (static site, Vite build)

## Prerequisites

- GitHub repo containing this project
- Render account, Vercel account
- `backend/.env` values (see below) — never commit real secrets to GitHub

## 1. Backend on Render

1. Create a new **Web Service** on Render, connect the GitHub repo, and set the root directory to `backend/`.
2. Create a managed **PostgreSQL** database on Render (or use an existing PostgreSQL 17 instance).
3. Set these environment variables on the Render web service:

| Variable | Example value | Notes |
|---|---|---|
| `PORT` | `10000` | Render assigns the port at runtime |
| `NODE_ENV` | `production` | |
| `PGUSER` / `PGHOST` / `PGDATABASE` / `PGPASSWORD` / `PGPORT` | from Render DB | pg connection |
| `DATABASE_URL` | `postgresql://...` | alternative single-string connection |
| `JWT_SECRET` | long random string | keep secret |
| `JWT_EXPIRES_IN` | `24h` | |
| `CORS_ORIGINS` | `https://<your-vercel-app>.vercel.app` | comma-separated allowed origins |
| `BCRYPT_SALT_ROUNDS` | `12` | |

4. Build command: `npm install`  
   Start command: `npm start`  
5. After deploy, initialize the database:

```bash
psql -U <dbuser> -d <dbname> -f database/schema.sql
psql -U <dbuser> -d <dbname> -f database/seed.sql
```

(Or run these via Render's database shell / your preferred SQL client.)

6. Verify: `GET https://<render-backend>.onrender.com/health` → `200`.

### `render.yaml` (optional, infrastructure-as-code)

Create `community-connect/render.yaml` and render it in the Render dashboard:

```yaml
services:
  - type: web
    name: community-connect-api
    env: node
    rootDir: backend
    buildCommand: npm install
    startCommand: npm start
    envVars:
      - key: NODE_ENV
        value: production
      - key: JWT_EXPIRES_IN
        value: 24h
      - key: BCRYPT_SALT_ROUNDS
        value: "12"
      - key: CORS_ORIGINS
        sync: false
      - key: DATABASE_URL
        fromDatabase:
          name: community-connect-db
          property: connectionString
databases:
  - name: community-connect-db
    plan: free
```

## 2. Frontend on Vercel

1. Import the GitHub repo into Vercel.
2. Set these project settings:
   - **Framework preset:** Vite
   - **Root directory:** `frontend/`
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
   - **Install command:** `npm install`
3. Add environment variable:

| Variable | Value |
|---|---|
| `VITE_API_URL` | `https://<your-render-backend>.onrender.com` |

4. Deploy. Verify the frontend loads and API calls (login, browse opportunities) reach the Render backend.

### `vercel.json`

Create `community-connect/vercel.json`:

```json
{
  "version": 2,
  "builds": [
    { "src": "frontend/package.json", "use": "@vercel/static-build", "config": { "distDir": "dist" } }
  ],
  "routes": [
    { "src": "/(.*)", "dest": "frontend/index.html" }
  ]
}
```

Vercel detects Vite automatically; `vercel.json` is optional but documents the intent. The key setting is `VITE_API_URL` pointing at the live Render backend.

## 3. Portfolio site (this repo)

`C:\Users\epicc\portfolio\site/` contains a static HTML/CSS/JS marketing page. Deploy it to GitHub Pages:

- Push the `site/` contents to a `gh-pages` branch, or configure Pages to serve from the `/site` folder.
- Update the `#` placeholder links in `site/index.html` to the live Vercel app and GitHub repo after deploy.

## Environment variables checklist

- [ ] Backend: `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGINS`, `BCRYPT_SALT_ROUNDS`, `PORT`, `NODE_ENV`
- [ ] Frontend: `VITE_API_URL`
- [ ] Portfolio: update placeholder links to live app + repo