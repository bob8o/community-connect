# API Reference — CommunityConnect

Base URL (development): `http://localhost:5000/api`  
Base URL (production): your Render backend URL, e.g. `https://<service>.onrender.com/api`

All request/response bodies are JSON. `Content-Type: application/json` is required on requests with a body.

## Authentication model

- Login issues a JWT (24h expiry) set in an httpOnly cookie **and** returned in the response body as `token`.
- The frontend stores the token in `localStorage` (`cc_token`) and sends it as `Authorization: Bearer <token>` on every request (`frontend/src/services/api.js`).
- On a 401 response, the frontend clears the session and logs the user out globally.
- `POST /auth/logout` clears the cookie and invalidates the client session.

Endpoints marked **(auth)** require a valid token. Endpoints marked **(admin)** require the `nonprofit_admin` role.

## Auth

### `POST /auth/register`
**Body:** `{ name, email, password, role }`  
**Response (201):** `{ user: { id, name, email, role }, token }`  
Validates email format, password strength, and unique email. `role` must be `volunteer` or `nonprofit_admin`.

### `POST /auth/login`
**Body:** `{ email, password }`  
**Response (200):** `{ user, token }` — JWT in httpOnly cookie + body.

### `POST /auth/logout`
**Response (200):** `{ message: "Logged out" }` — clears the httpOnly cookie.

### `GET /auth/me` **(auth)**
**Response (200):** `{ user: { id, name, email, role } }` — returns the session user.

## Opportunities

### `GET /opportunities`
**Response (200):** `{ opportunities: [ { id, nonprofit_id, title, description, location, date_time, capacity, is_active, created_at } ] }`

### `POST /opportunities` **(admin)**
**Body:** `{ nonprofit_id, title, description, location, date_time, capacity, is_active }`  
**Response (201):** created opportunity. The admin must own the referenced nonprofit (checked via JOIN on `users.id = nonprofits.user_id`).

### `GET /opportunities/:id`
**Response (200):** full opportunity object, or 404 if not found.

### `PUT /opportunities/:id` **(admin, owner)**
**Body:** any updatable fields  
**Response (200):** updated opportunity. 403 if the admin does not own the opportunity's nonprofit.

### `DELETE /opportunities/:id` **(admin, owner)**
**Response (200):** `{ message }`. 403 if not the owner; cascades to signups.

## Signups

### `POST /signups` **(auth)**
**Body:** `{ opportunity_id }`  
**Response (201):** created signup. Enforces opportunity capacity and that the opportunity is active; prevents duplicate signups by the same user.

### `GET /signups/me` **(auth)**
**Response (200):** `{ signups: [ ... ] }` — the current user's signups with opportunity details.

### `DELETE /signups/:id` **(auth, owner)**
**Response (200):** `{ message }`. Users can only cancel their own signups.

## Nonprofits

### `GET /nonprofits`
**Response (200):** `{ nonprofits: [ ... ] }`

### `POST /nonprofits` **(admin)**
**Body:** `{ name, description, ... }`  
**Response (201):** created nonprofit, linked to the admin's user account.

### `GET /nonprofits/:id`
**Response (200):** full nonprofit object, or 404.

## Resources

### `GET /resources`
**Response (200):** `{ resources: [ ... ] }`

### `POST /resources` **(admin)**
**Body:** `{ title, url, description, ... }`  
**Response (201):** created resource.

### `PUT /resources/:id` **(admin)**
**Response (200):** updated resource. Any nonprofit_admin may edit any resource.

### `DELETE /resources/:id` **(admin)**
**Response (200):** `{ message }`.

## Error envelope

All errors return a consistent JSON body:

```json
{ "error": "Human-readable message", "details": [ { "field": "email", "message": "..." } ] }
```

Common status codes: `400` validation error, `401` unauthenticated, `403` forbidden (RBAC), `404` not found, `500` server error.

## Validation

Input is validated with `express-validator`. Field-level failures are returned in the `details` array above (see `backend/middleware/validate.js`).

> **Note:** Paths above follow the app's route wiring in `backend/routes/`. Verify exact mount paths against those files before integrating against a fresh backend build.