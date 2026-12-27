# Database — CommunityConnect

PostgreSQL 17 with the `pgcrypto` extension. Schema lives in `database/schema.sql`; sample data in `database/seed.sql`.

## Design decisions

- **UUID primary keys** via `pgcrypto.gen_random_uuid()` — no sequential IDs exposed in URLs.
- **Parameterized queries** everywhere (`pg` Pool with `$1..$n` placeholders) — no string concatenation in SQL.
- **`ON DELETE CASCADE`** on foreign keys — deleting a user, nonprofit, or opportunity cleans up dependent rows automatically.
- **Indexes with `IF NOT EXISTS`** so schema.sql is idempotent and safe to re-run.
- **`updated_at` trigger** on every table — rows are stamped automatically on change.

## Tables

| Table | Purpose |
|---|---|
| `users` | Accounts: id (uuid PK), name, email (unique), password_hash (bcrypt), role (`volunteer`\|`nonprofit_admin`), created_at, updated_at |
| `nonprofits` | Organizations: id, user_id (FK → users, cascade), name, description, created_at, updated_at |
| `opportunities` | Volunteer listings: id, nonprofit_id (FK → nonprofits, cascade), title, description, location, date_time, capacity, is_active, created_at, updated_at |
| `signups` | Registrations: id, user_id (FK → users, cascade), opportunity_id (FK → opportunities, cascade), created_at |
| `resources` | Links/guides: id, title, url, description, created_at |

## Key constraints

- `users.email` is unique.
- `signups` has a unique constraint on `(user_id, opportunity_id)` — a user can't sign up for the same opportunity twice.
- `opportunities.nonprofit_id` references `nonprofits.id` with `ON DELETE CASCADE`.
- `signups.user_id` / `signups.opportunity_id` cascade on delete.
- `nonprofits.user_id` references `users.id` with `ON DELETE CASCADE` — an admin's nonprofits are removed if their account is deleted.

## Setup

Local (already configured for this project):

```bash
psql -U postgres -c "CREATE DATABASE community_connect;"
psql -U postgres -d community_connect -f database/schema.sql
psql -U postgres -d community_connect -f database/seed.sql
```

On Render, provision the managed PostgreSQL database and run the same two `.sql` files against it (see `docs/DEPLOYMENT.md`).

## Seed data

`database/seed.sql` creates:

- 2 users: a volunteer (`alex.rivera@example.com`) and a nonprofit admin (`dana.chen@greenfuture.org`), both with password `Password123!` (real bcrypt hash, `$2a$12`)
- Nonprofits linked to the admin user
- Opportunities with varying capacity and active status
- Resources (links/guides)

Passwords use `$2a$12$...` bcrypt hashes. Do not use the seed accounts in production.

## Extending the schema

Add new tables in `database/schema.sql` following the existing pattern (uuid PK, `created_at`/`updated_at` timestamptz, `ON DELETE CASCADE` foreign keys, `IF NOT EXISTS` indexes), then re-run the schema file against your database.