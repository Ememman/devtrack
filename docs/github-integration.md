# GitHub Integration Specification (Phase 2)

> Status: **Planned for Phase 2** (not implemented in Phase 1).

## Core Principles
- **24/7 Independent Operation**: GitHub synchronization runs continuously regardless of working hours, weekends, or whether the Electron desktop companion is running.
- **No Reliance Solely on Events Feed**: Historical data backfill will query repository, commit, issue, pull request, review, and release endpoints with pagination and rate-limit handling.
- **Idempotency**: Every GitHub entity uses stable GitHub identifiers with unique indexes to prevent duplicate records across webhooks, backfill, and scheduled fallback syncs.
- **Security**: GitHub OAuth access tokens are encrypted at rest in MongoDB using `ENCRYPTION_KEY` and never exposed to the frontend or Electron renderer. Webhook payloads are verified via HMAC-SHA256 using `GITHUB_WEBHOOK_SECRET`.

## Required Environment Variables (Phase 2)
- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`
- `GITHUB_CALLBACK_URL`
- `GITHUB_WEBHOOK_SECRET`
- `REDIS_URL` (for BullMQ background sync jobs)
