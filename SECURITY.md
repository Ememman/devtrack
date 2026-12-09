# Security Policy

## Supported Versions

DevTrack is actively maintained on the `main` branch. Security fixes are applied to the latest release on `main`.

| Version / Branch | Supported          |
| ---------------- | ------------------ |
| `main` (latest)  | :white_check_mark: |
| Older snapshots  | :x:                |

---

## Security Architecture

DevTrack is designed with defense-in-depth and strict privacy boundaries across all four applications:

- **Authentication & Sessions:** Short-lived JWT access tokens (`15m`) with rotating refresh tokens (`7d`), hashed refresh token storage, and revocable per-device tokens (`X-Device-Token`) for the Electron desktop companion.
- **OAuth 2.0 Hardening:** GitHub and Google OAuth flows use `HttpOnly`, `SameSite=Lax`, `Secure` CSRF `state` cookies and single-use 60-second authorization exchange codes (`POST /api/v1/auth/oauth/exchange`) so tokens are never exposed in browser URLs.
- **Encrypted Secrets at Rest:** Connected GitHub OAuth access tokens are encrypted with **AES-256-GCM** using `ENCRYPTION_KEY` before being stored in MongoDB and are never returned to the frontend or desktop renderer.
- **Webhook Verification:** Incoming GitHub webhooks are verified against the raw request body using **HMAC-SHA256** (`X-Hub-Signature-256`) with timing-safe comparison.
- **HTTP & API Protections:** Hardened `helmet` headers (including HSTS in production), strict `CORS_ORIGINS` allow-listing, global `ValidationPipe` (`whitelist` + `forbidNonWhitelisted`), and `@nestjs/throttler` rate limiting on auth and API endpoints.
- **Electron & Extension Privacy:** The Electron companion enforces `contextIsolation: true`, `nodeIntegration: false`, and `sandbox: true`. Neither the desktop companion nor the Chrome/Edge extension captures keystrokes, source code, editor contents, messages, passwords, or incognito sessions.

---

## Reporting a Vulnerability

If you discover a security vulnerability in DevTrack, **please do not open a public GitHub Issue**.

Instead, report it privately using one of the following methods:

1. **GitHub Security Advisories (Preferred):**  
   Go to the repository's **Security** tab → **Advisories** → **Report a vulnerability**.
2. **Direct Maintainer Contact:**  
   Reach out via [github.com/Ememman](https://github.com/Ememman) with details of the issue.

### What to Include
- A clear description of the vulnerability and its potential impact.
- Affected component (`apps/api`, `apps/web`, `apps/desktop`, or `apps/browser-extension`).
- Step-by-step reproduction instructions or a minimal proof of concept.
- Any suggested remediation if known.

### Response Timeline
- **Acknowledgment:** Within 48 hours of receiving your report.
- **Triage & Assessment:** Within 5 business days.
- **Remediation:** Critical vulnerabilities are prioritized for immediate patching and coordinated disclosure.

Thank you for helping keep DevTrack and its users safe.
