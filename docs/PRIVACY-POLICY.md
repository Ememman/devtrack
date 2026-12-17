# DevTrack Privacy Policy (Draft v1.0)

> [!WARNING]
> **Not Legal Advice — Legal Review Required:** This document is an engineering-accurate draft template prepared to align with DevTrack's actual data flows. Before opening DevTrack to third-party or commercial users, have qualified legal counsel review and localize it for applicable jurisdictions (e.g., GDPR, CCPA/CPRA, Philippines Data Privacy Act of 2012 / RA 10173).

**Effective Date:** Draft — Pending Legal Sign-Off  
**Controller / Operator:** `[Insert Operator Name / Entity & Contact Email]`

---

## 1. Core Privacy Principles
- **Explicit Consent & Per-Feature Opt-In:** Desktop tracking and browser-domain tracking are **off by default** until you explicitly opt in via the Privacy Center (`/privacy`).
- **Local-First Redaction:** Sensitive applications (password managers, banking/OTP titles) and chat/email window titles are dropped or stripped locally in the Electron companion **before** any payload leaves your machine.
- **No Content Surveillance:** DevTrack **never** records source code, file contents, keystrokes, screenshots, clipboard data, microphone/camera streams, or Incognito/InPrivate browsing tabs.

## 2. Information We Collect
See [DATA-INVENTORY.md](./DATA-INVENTORY.md) for the exact collection-by-collection schema, storage location, and retention schedule. In summary:
1. **Account & Authentication Data:** Email, display name, username, password hash (`scrypt`), OAuth provider identifiers (GitHub/Google), TOTP 2FA secrets (encrypted with AES-256-GCM), active session metadata, and scoped PAT hashes (`dt_pat_`).
2. **GitHub Metadata (Opt-In):** Repositories, commit metadata (SHA, message, timestamp, line counts), issues, pull requests, reviews, and contribution counts.
3. **Desktop Activity Metadata (Opt-In):** Foreground Windows application name, executable identifier, optional redacted window title, OS idle intervals, and duration during your configured working schedule.
4. **Browser Domain Metadata (Opt-In):** Active tab hostname and duration **only** for domains explicitly listed in your allow-list.
5. **User-Authored Journey Content:** Projects, milestones, focus sessions, goals, developer journal entries, and Wrapped reports.
6. **Security & Audit Logs:** Security-relevant events (login, token creation/revocation, export, settings changes) with truncated IP/User-Agent metadata.

## 3. How We Use Your Data
- Compute your personal productivity analytics, Focus Score, streaks, and Monthly/Yearly Wrapped reports.
- Authenticate your web, desktop companion, and browser extension sessions securely.
- Maintain operational reliability and prevent abuse (rate limiting, refresh-token reuse detection).
- We **do not** sell your personal data or share it with third-party ad networks.

## 4. Subprocessors & Storage Locations
| Subprocessor | Purpose | Data Processed |
| :--- | :--- | :--- |
| **MongoDB Atlas** | Primary encrypted database | All collections listed in `DATA-INVENTORY.md` |
| **Render** | NestJS API hosting | Transient in-flight API requests & structured scrubbed logs |
| **Vercel** | Next.js Web hosting & `/api/v1` proxy | Static assets & proxied API traffic |
| **GitHub API** | Developer activity sync (opt-in) | OAuth tokens & repository/contribution metadata |
| **Sentry** *(optional, if DSN configured)* | Error diagnostics | Scrubbed stack traces (tokens/cookies/titles stripped) |

## 5. Retention, Compaction & Deletion
- **Raw Activity Segments:** Configurable in Settings/Privacy Center (`90`, `180` default, `365` days, or `Forever`). Older segments are aggregated into `DailyProductivityRollup`, soft-deleted for a **7-day grace window**, and then permanently purged.
- **Full Account Deletion:** Initiating deletion in `/privacy` (requiring `DELETE` confirmation) executes an immediate cascade hard-delete across **every** user-scoped MongoDB collection and clears auth cookies.
- **Backup-Retention Caveat:** Encrypted MongoDB Atlas point-in-time snapshots expire automatically according to your Atlas backup retention policy (typically 7–35 days). Deleted accounts are never restored from backup except in a full disaster-recovery event, in which case deletion requests are re-applied.

## 6. Your Rights
- **Access & Portability:** Export all your data in JSON (`GET /api/v1/settings/export`) or formula-safe CSV (`GET /api/v1/settings/export/csv`) at any time.
- **Rectification:** Edit, split, merge, reassign, or delete individual activity segments directly in `/activity`.
- **Erasure:** Permanently delete your entire account in `/privacy`.
- **Withdrawal of Consent:** Disable any tracking feature at any time in `/privacy` or press `Ctrl+Shift+P` in the Electron companion.

## 7. Legal-Review-Needed Checklist
- [ ] Confirm governing law, data controller entity address, and Data Protection Officer (DPO) contact.
- [ ] Add Data Processing Agreements (DPAs) / Standard Contractual Clauses (SCCs) for MongoDB Atlas, Vercel, and Render if serving EU/UK users.
- [ ] Define age-of-consent threshold (13 / 16 depending on jurisdiction).
