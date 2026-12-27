# User Guide — CommunityConnect

CommunityConnect has two kinds of users: **volunteers** and **nonprofit administrators**. Pick the role that matches you when you register.

## Getting started

1. Open the live app (link in the portfolio site header).
2. Click **Sign up** and enter your name, email, password, and role.
3. Log in with your email and password.
4. Your session stays active for 24 hours. Click **Sign out** in the navbar when you're done.

## As a volunteer

### Browse opportunities
From the home page or the **Opportunities** page, you can see all active volunteer opportunities with their title, description, location, date/time, and remaining capacity.

### Sign up for an opportunity
Open an opportunity's detail page and click **Sign up**. You will see it on your dashboard. If the opportunity is full or inactive, sign-up is not allowed.

### My dashboard
Visit **Dashboard** to see your upcoming signups. You can cancel any signup at any time — the slot becomes available to other volunteers.

## As a nonprofit administrator

### Create an opportunity
1. Log in as a `nonprofit_admin`.
2. Go to **Manage Opportunities** and click **Create opportunity**.
3. Fill in title, description, location, date/time, and capacity, then submit.
4. The opportunity appears publicly for volunteers to sign up.

### Manage your opportunities
From **Manage Opportunities** you can:
- **Edit** an opportunity you own (title, date, capacity, active status).
- **Deactivate/delete** an opportunity. Deleting removes it and cancels all signups for it (`ON DELETE CASCADE`).

### Manage resources
From **Manage Resources** you can create, edit, and delete resources (links, guides, forms) for your community. Any nonprofit admin can edit any resource.

## Roles and permissions

| Action | Volunteer | Nonprofit admin |
|---|---|---|
| Browse opportunities | ✅ | ✅ |
| Sign up / cancel own signups | ✅ | ✅ |
| Create opportunities | ❌ | ✅ |
| Edit/delete own opportunities | ❌ | ✅ |
| Manage resources | ❌ | ✅ |
| Access admin pages as volunteer | ❌ (403) | ✅ |

Volunteers who try to reach admin pages receive a `403 Forbidden` response.

## Default demo accounts

Seed data includes two accounts (password `Password123!` for both):

- `alex.rivera@example.com` — volunteer
- `dana.chen@greenfuture.org` — nonprofit_admin

Use these to explore both roles without creating your own account.

## Tips

- Sign-ups are limited by the opportunity's capacity — sign up early.
- Only the nonprofit that owns an opportunity can edit or delete it.
- If you're logged out unexpectedly, your session (24h JWT) may have expired — just log in again.