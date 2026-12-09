# DevTrack API Documentation

Base URL (local development): `http://localhost:4000/api/v1`

## Response Envelope

All successful responses follow a consistent JSON envelope:

```json
{
  "success": true,
  "data": {},
  "timestamp": "2026-12-09T01:35:00.000Z"
}
```

All error responses follow:

```json
{
  "success": false,
  "statusCode": 400,
  "error": "Bad Request",
  "message": ["email must be an email"],
  "path": "/api/v1/auth/login",
  "timestamp": "2026-12-09T01:35:00.000Z"
}
```

---

## Phase 1 Endpoints

### Health
- `GET /health` — Public health check returning API status, version, uptime, and MongoDB connection state.

### Authentication
- `POST /auth/register` — Register a new user account, create default `userpreferences` (with `Asia/Manila` schedule), and return `{ user, tokens }`.
- `POST /auth/login` — Authenticate with email + password and return `{ user, tokens }`.
- `POST /auth/refresh` — Exchange a valid refresh token for rotated `{ user, tokens }`.
- `POST /auth/logout` — Revoke the current refresh session (requires Bearer token or refresh token).
- `GET /auth/me` — Return the authenticated user's profile (requires Bearer access token).

### Users
- `GET /users/me` — Return the authenticated user's profile and preferences (requires Bearer access token).

---

## Planned Endpoint Groups (Phases 2–9)
- **GitHub (Phase 2)**: `/github/*`, `/repositories/*`, `/commits`, `/issues`, `/pull-requests`, `/activities/*`, `/webhooks/github`
- **Desktop & Browser (Phase 4–5)**: `/desktop/*`, `/schedules/*`
- **Productivity & Focus (Phase 6)**: `/productivity/*`, `/focus-sessions/*`
- **Developer Journey (Phase 7)**: `/journal/*`, `/projects/*`, `/goals/*`, `/achievements/*`, `/technologies/*`
- **Wrapped (Phase 8–9)**: `/wrapped/monthly`, `/wrapped/yearly`, `/wrapped/:id`
