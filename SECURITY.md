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
- **Encrypted Secrets at Rest:** Connected GitHub OAuth access tokens and TOTP 2FA secrets are encrypted with **AES-256-GCM** using versioned key IDs (`v1:<kid>:<iv>:<tag>:<ciphertext>`, binding `kid` as AAD) and are never returned to the frontend or desktop renderer.

### Zero-Downtime Encryption Key Rotation
To rotate `ENCRYPTION_KEY` without breaking existing GitHub tokens or 2FA secrets:
1. Generate a new 64-character hex key (`openssl rand -hex 32`).
2. Move your old key into `ENCRYPTION_KEY_PREVIOUS` with its old `kid` (e.g. `ENCRYPTION_KEY_PREVIOUS=k1:<old-hex-key>`).
3. Set `ENCRYPTION_KEY_ID=k2` and `ENCRYPTION_KEY=<new-hex-key>`, then redeploy the API.
4. DevTrack will decrypt existing `k1` and legacy payloads transparently and **lazily re-encrypt** them under `k2` on next read/sync. Once all active records have rotated, remove `ENCRYPTION_KEY_PREVIOUS`.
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


---

## Threat Model Summary & Security Runbooks

### 1. Threat Model Boundaries
| Boundary | Primary Threats | Enforced Controls |
| --- | --- | --- |
| **Web ↔ API (`/api/v1/*`)** | XSS token theft, CSRF, session hijacking, multi-tab refresh races, Mongo operator injection | Access token in JS memory only; `HttpOnly; SameSite=Lax; Secure` refresh cookie; double-submit `X-CSRF-Token`; `Origin` allow-list on mutating calls; 10s rotation grace window + whole-family revocation on replay; recursive `mongoSanitizeMiddleware` |
| **OAuth & Account Takeover** | Unverified-email linking, lockout via unlinking last provider, credential stuffing | `emailVerifiedByProvider === true` required before email linking; `unlinkOAuthProvider` blocks removing last sign-in method; 5-attempt/15m lockout; `scrypt` hashing; TOTP 2FA + step-up `verifyStepUp()` |
| **Electron Companion ↔ API** | Compromised/outdated client leaking private titles or replaying batches | Server-side `enforceServerPrivacy()` (password managers/banking/incognito blocked, messaging titles stripped, JWTs/tokens redacted, 200-char cap); `X-Idempotency-Key` unique index (`syncbatchidempotencies`, 30d TTL) |
| **Extension ↔ Local Bridge (`127.0.0.1:47891`)** | DNS rebinding, cross-site localhost probing, unauthorized extension spoofing | Loopback-only bind; `Host` validation; strict `Origin` allow-list + optional 32-char Extension ID pinning; per-install `X-DevTrack-Bridge-Secret` (`timingSafeEqual`, rotatable); 8 KB cap; 120 req/min rate limit; Zod schema validation |
| **Electron Renderer & Local Storage** | RCE via renderer compromise, plaintext secrets on disk | `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, strict `script-src 'self'` CSP, navigation/new-window blocking, Zod IPC validation, Windows DPAPI (`safeStorage`) with machine-derived AES-256-GCM fallback (never plaintext) |

### 2. AES-256-GCM Keyring Rotation & Key-Loss Runbook
1. Generate a new 32+ byte random key (`openssl rand -hex 32`).
2. Move your current `ENCRYPTION_KEY` into `ENCRYPTION_KEY_PREVIOUS` as `<oldKid>:<oldKey>` (e.g., `k1:<oldKey>`).
3. Set `ENCRYPTION_KEY=<newKey>` and increment `ENCRYPTION_KEY_ID=k2`.
4. Deploy `apps/api`: existing `v1:k1:...` secrets decrypt via `ENCRYPTION_KEY_PREVIOUS` and **lazily re-encrypt** under `v1:k2:...` on next read/sync.
5. **Key-Loss Behavior**: If an encryption key is permanently lost, `decryptSecretVersioned()` fails safely with an auth-tag error; `GitHubService` catches it and returns HTTP `400` prompting the user to reconnect GitHub in Settings → GitHub (and 2FA users can recover via single-use recovery codes).
