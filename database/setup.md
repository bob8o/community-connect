# CommunityConnect — Database Setup

This directory contains the PostgreSQL database layer for CommunityConnect:

- `schema.sql` — Complete schema: tables, constraints, indexes, triggers
- `seed.sql` — Seed data: 2 users, 3 nonprofits, 6 opportunities, 4 resources

Dialect: PostgreSQL 15+ (uses the `pgcrypto` extension for `gen_random_uuid()`).

---

## 1. Local Development Setup

### Prerequisites

Install PostgreSQL 15 or newer:

- **macOS** (Homebrew): `brew install postgresql@15`
- **Ubuntu/Debian**: `sudo apt-get install postgresql-15 postgresql-contrib-15`
- **Windows**: Download the installer from https://www.postgresql.org/download/windows/ or use Chocolatey: `choco install postgresql`

Start the service (examples):

```bash
# macOS (Homebrew)
brew services start postgresql@15

# Ubuntu/Debian
sudo service postgresql start
# or: sudo systemctl start postgresql
```

### Create the database and user

Connect as the `postgres` superuser:

```bash
# macOS (Homebrew)
psql postgres

# Ubuntu/Debian
sudo -u postgres psql
```

Then, inside the `psql` prompt:

```sql
CREATE ROLE communityconnect WITH LOGIN PASSWORD 'changeme';
CREATE DATABASE communityconnect OWNER communityconnect;
\q
```

Grant the role permissions to create extensions (needed for `pgcrypto`):

```bash
psql -U postgres -d communityconnect -c "ALTER ROLE communityconnect WITH CREATEDB;"
```

> Use a strong password in place of `changeme`. Never commit real passwords to version control.

### Apply the schema

From the `database/` directory:

```bash
psql -U communityconnect -d communityconnect -f schema.sql
```

Expected result: `CREATE EXTENSION`, `CREATE TABLE`, `CREATE INDEX`, `CREATE FUNCTION`, `CREATE TRIGGER` — no errors.

### Load the seed data

```bash
psql -U communityconnect -d communityconnect -f seed.sql
```

Verify the data loaded:

```bash
psql -U communityconnect -d communityconnect -c "SELECT count(*) AS users FROM users;"
psql -U communityconnect -d communityconnect -c "SELECT count(*) AS nonprofits FROM nonprofits;"
psql -U communityconnect -d communityconnect -c "SELECT count(*) AS opportunities FROM opportunities;"
psql -U communityconnect -d communityconnect -c "SELECT count(*) AS resources FROM resources;"
```

### Connect your application

Set the `DATABASE_URL` environment variable (example):

```bash
export DATABASE_URL="postgresql://communityconnect:changeme@localhost:5432/communityconnect"
```

Your API should connect with this URL and run `schema.sql` on first deploy (or via your migration tooling).

---

## 2. Render Deployment

Render offers managed PostgreSQL databases. Follow these steps.

### Create the database on Render

1. Log in to https://dashboard.render.com.
2. Click **New +** → **PostgreSQL**.
3. Configure:
   - **Database name**: `communityconnect`
   - **Database user**: `communityconnect` (or let Render generate one)
   - **Region**: pick the region closest to your users / API service
   - **Plan**: Free tier works for development; Standard or higher for production
4. Click **Create Database**.

Render will provision the database and display the **Internal Database URL** (for services in the same Render region) and the **External Database URL** (for access from outside Render).

### Connect the API service

1. Go to your API/web service on Render → **Environment**.
2. Add `DATABASE_URL` set to the **Internal Database URL** (if the API and DB are in the same Render region) or the **External Database URL** otherwise.
3. Add any other required vars (e.g. `JWT_SECRET`, `NODE_ENV=production`).
4. Save changes — Render will redeploy the service.

### Run the schema and seeds on Render

Render does not run `schema.sql` automatically. Choose one of these approaches:

**Option A — psql via Render shell (one-time):**

1. Open the PostgreSQL dashboard page → **Connect** → **psql command in Shell** (or use the Render CLI / web shell).
2. Run:

```bash
psql "$DATABASE_URL" -f /path/to/schema.sql
psql "$DATABASE_URL" -f /path/to/seed.sql
```

**Option B — Run from your deploy script / migration runner:**

Add a release or build command that applies the schema before the API starts, e.g.:

```bash
psql "$DATABASE_URL" -f database/schema.sql
```

**Option C — Application-run migrations:**

Have your API execute `schema.sql` (or an equivalent migration tool such as prisma, knex, or golang-migrate) on startup. Use `CREATE EXTENSION IF NOT EXISTS pgcrypto;` and `CREATE TABLE IF NOT EXISTS` / `ON CONFLICT DO NOTHING` so repeated runs are safe.

### Render-specific notes

- The `pgcrypto` extension is available on Render PostgreSQL and `CREATE EXTENSION IF NOT EXISTS pgcrypto;` works without superuser privileges on Render-managed databases.
- If you use the **External Database URL**, make sure your API service allows outbound connections and use SSL (`?sslmode=require`) if your driver requires it:
  ```
  postgresql://user:password@host.render.internal:5432/dbname?sslmode=require
  ```
- Backups: enable automated backups on the Render database dashboard for production.

---

## 3. Reset / Re-seed

To wipe and reload everything (local development only — destroys all data):

```bash
psql -U communityconnect -d communityconnect -c "
  DROP TABLE IF EXISTS signups, opportunities, resources, nonprofits, users CASCADE;
  DROP EXTENSION IF EXISTS pgcrypto;
"
psql -U communityconnect -d communityconnect -f schema.sql
psql -U communityconnect -d communityconnect -f seed.sql
```

---

## 4. Schema at a glance

| Table | Purpose | Key relationships |
|-------|---------|-------------------|
| `users` | Platform accounts (volunteers & nonprofit admins) | `email` unique; `role` CHECK |
| `nonprofits` | Organizations posting opportunities | `user_id` → `users(id)` CASCADE |
| `opportunities` | Volunteer opportunities | `nonprofit_id` → `nonprofits(id)` CASCADE; `updated_at` trigger |
| `signups` | Volunteer signups | `opportunity_id` → `opportunities(id)` CASCADE; `volunteer_id` → `users(id)` CASCADE; one signup per volunteer per opportunity |
| `resources` | Community resources | standalone |

All primary keys are UUIDs generated with `gen_random_uuid()` (pgcrypto). `created_at` defaults to `now()`.

---

## 5. Security checklist

- [ ] Replace placeholder passwords / `changeme` with strong values
- [ ] Store `DATABASE_URL` in environment variables, never in source control
- [ ] Seed `password_hash` values are placeholders — replace with real bcrypt hashes before production
- [ ] Restrict database access to trusted networks / Render internal connections
- [ ] Enable automated backups for production
