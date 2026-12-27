# CommunityConnect

A full-stack volunteer coordination platform that connects students and volunteers with local nonprofit opportunities — built as a college admissions portfolio project (Computer Science / Engineering).

**Live app:** https://community-connect.vercel.app *(placeholder — update after Vercel deploy)*  
**API:** https://community-connect-api.onrender.com *(placeholder — update after Render deploy)*  
**Repo:** https://github.com/epiccman113/community-connect *(to be confirmed)*

## What it is

CommunityConnect lets volunteers browse, sign up for, and track local volunteer opportunities, and lets nonprofit administrators create and manage their own opportunities and resources. It is a complete, end-to-end web application: React + Tailwind frontend, Node.js/Express REST API, and PostgreSQL database, with JWT authentication, role-based access control, and deployment configs for Render and Vercel.

## Features

- **Volunteer flow:** register/log in, browse and filter opportunities, sign up with one click, view and cancel signups on a personal dashboard
- **Nonprofit admin flow:** create, edit, and deactivate opportunities; publish and manage resources
- **Authentication:** JWT (24h expiry), httpOnly cookie with Bearer-token fallback, bcrypt password hashing
- **Authorization:** role-based access control (volunteer vs nonprofit_admin); volunteers cannot perform admin actions (403)
- **Data safety:** UUID primary keys, parameterized queries, `ON DELETE CASCADE` foreign keys, pgcrypto encryption
- **API:** consistent JSON error envelopes, express-validator input validation, CORS configured

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, React Router, Lucide icons, Axios |
| Backend | Node.js, Express |
| Database | PostgreSQL 17 (pgcrypto extension) |
| Auth | JWT, bcrypt |
| Hosting | Render (backend + managed PostgreSQL), Vercel (frontend) |

## Quick start (local)

**Prerequisites:** Node.js 18+, PostgreSQL 17.

### 1. Backend

```bash
cd backend
npm install
```

The file `backend/.env` is already configured (`PORT=5000`, database credentials, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGINS`, `BCRYPT_SALT_ROUNDS`).

Create the database and load schema + seed data:

```bash
# Create database (run once)
psql -U postgres -c "CREATE DATABASE community_connect;"

# Load schema (tables, indexes, triggers)
psql -U postgres -d community_connect -f database/schema.sql

# Load seed data (2 sample users, nonprofits, opportunities, resources)
psql -U postgres -d community_connect -f database/seed.sql
```

Start the API:

```bash
npm start        # http://localhost:5000
```

Verify: `http://localhost:5000/health` should return `200`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
```

The dev server proxies `/api` to `http://localhost:5000` (see `frontend/vite.config.js`). Set `VITE_API_URL` in `frontend/.env` or on your hosting platform to point at a remote API.

### 3. Default accounts (from `database/seed.sql`)

| Email | Password | Role |
|---|---|---|
| alex.rivera@example.com | `Password123!` | volunteer |
| dana.chen@greenfuture.org | `Password123!` | nonprofit_admin |

## Project structure

```
community-connect/
├── backend/              # Node.js + Express API
│   ├── server.js         # App entry point, CORS, routes, error handler
│   ├── config/db.js      # pg Pool + query() helper
│   ├── middleware/       # auth.js, validate.js
│   ├── controllers/      # auth, opportunity, signup, nonprofit, resource
│   ├── routes/           # route wiring with auth guards
│   └── .env              # environment variables
├── database/
│   ├── schema.sql        # 5 tables, pgcrypto, UUIDs, cascades
│   ├── seed.sql          # sample users, nonprofits, opportunities, resources
│   └── setup.md          # local + Render database setup
├── frontend/             # React + Vite + Tailwind app
│   ├── src/
│   │   ├── services/api.js      # Axios client + auth interceptors
│   │   ├── context/AuthContext.jsx
│   │   ├── components/          # Navbar, cards, ProtectedRoute
│   │   └── pages/               # Home, Login, Register, Dashboard, etc.
│   ├── vite.config.js
│   └── tailwind config...
├── docs/                 # API.md, DEPLOYMENT.md, USER_GUIDE.md, DATABASE.md
└── README.md
```

## Documentation

- `docs/API.md` — endpoint reference, auth model, error envelopes, RBAC
- `docs/DEPLOYMENT.md` — Render + Vercel deployment
- `docs/USER_GUIDE.md` — volunteer and nonprofit admin workflows
- `docs/DATABASE.md` — schema, seed data, setup

## Deployment

Backend deploys to Render (web service + managed PostgreSQL) via `render.yaml`; frontend deploys to Vercel via `vercel.json`. See `docs/DEPLOYMENT.md` for the full steps and required environment variables.

## License

MIT. Educational portfolio project — not for production use without a security review.