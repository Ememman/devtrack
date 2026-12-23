# GitHub Permissions Review & GitHub App Migration Proposal

Last updated: 2026-12-23

## 1. Current Permissions Audit (Confirmed in Code)

| Integration Path | Location | Current Scopes | Risk Assessment |
|---|---|---|---|
| **GitHub OAuth Sign-In** | `apps/api/src/auth/auth.service.ts:399` | `read:user user:email repo` | **High (Over-privileged):** Classic `repo` grants **full read/write** access to every public & private repo the user can access (including org repos), even though DevTrack only reads commits, PRs, issues, and reviews. |
| **Manual PAT Connect** | `apps/api/src/github/github.service.ts` | User-supplied classic or fine-grained PAT | **Medium:** Classic PATs with `repo` are long-lived and grant write access; fine-grained PATs expire manually and require manual rotation. |

## 2. Recommended Migration: GitHub App (\$0/mo)

Migrating to a **GitHub App** eliminates broad write permissions and org-repo leakage at the GitHub authorization layer:

| Permission | Access Level | Why DevTrack Needs It |
|---|---|---|
| **Metadata** | `Read-only` (mandatory) | Repository names, visibility, languages, stars |
| **Contents** | `Read-only` | Commit history & commit timestamps (never reads source files) |
| **Pull requests** | `Read-only` | PR velocity, cycle time, review turnaround |
| **Issues** | `Read-only` | Opened/closed issues tracking |
| **Checks / Actions** | `Read-only` (optional, for Phase 7 CI metrics) | Workflow status & deployment metrics |
| **Email addresses** (Account) | `Read-only` | Verified email attribution for sign-in & commit matching |
| **Webhooks** | Managed automatically by the GitHub App | Replaces manual per-repo webhook registration (`admin:repo_hook` no longer needed) |

### Key Security & Operational Advantages
1. **Zero code-write access:** Even if an API token were compromised, an attacker cannot push commits, modify workflows, or delete branches.
2. **Per-repository installation picker:** Users explicitly choose only their personal/collaborator repositories — organization repositories are never accessible to DevTrack.
3. **Short-lived tokens:** User-to-server tokens expire in 8 hours (with refresh tokens) and installation tokens expire in 1 hour.
4. **Built-in App Webhooks:** Single signed webhook endpoint across all installed repositories with zero manual per-repo setup.

## 3. Zero-Downtime Migration Plan (When Approved)

1. **Create the GitHub App** in GitHub Developer Settings with the read-only permissions table above, callback URL `https://devtrack-vqsz.onrender.com/api/v1/auth/github/callback`, and webhook URL `https://devtrack-vqsz.onrender.com/api/v1/github/webhook`.
2. **Add env vars** on Render: `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY` (PEM, base64-encoded), `GITHUB_APP_CLIENT_ID`, `GITHUB_APP_CLIENT_SECRET`.
3. **Dual-mode backend:** Keep existing `GitHubAccount` records working; add `installationId` and `authMode: 'github_app' | 'oauth' | 'pat'`. New connections default to GitHub App; show an optional "Upgrade to Least-Privilege GitHub App" banner in Settings for existing OAuth/PAT users.
4. **Sunset broad `repo` OAuth scope:** After migrating active users, drop `repo` from `auth.service.ts:399` (keeping only `read:user user:email` for login).
