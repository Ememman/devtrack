# DevTrack Terms of Service (Draft v1.0)

> [!WARNING]
> **Not Legal Advice — Legal Review Required:** This is a draft template aligned with DevTrack's technical architecture. Have qualified legal counsel review and finalize these terms before offering DevTrack to external or commercial users.

**Effective Date:** Draft — Pending Legal Sign-Off  
**Operator:** `[Insert Operator Name / Entity]`

---

## 1. Acceptance of Terms
By creating a DevTrack account, installing the Electron Desktop Companion, or loading the Chrome/Edge Browser Extension, you agree to these Terms of Service and our [Privacy Policy](./PRIVACY-POLICY.md).

## 2. Personal Productivity Tool — Not Employee Surveillance
DevTrack is designed exclusively as a **personal developer analytics and self-tracking platform**. You agree not to deploy the DevTrack Desktop Companion or Browser Extension on any device without the explicit, informed consent of the device's primary user.

## 3. Account Security & Credentials
- You are responsible for safeguarding your password, 2FA recovery codes, Personal Access Tokens (`dt_pat_*`), Desktop Device Tokens (`X-Device-Token`), and local bridge pairing secrets.
- You may revoke any session, device, or API key immediately from **Settings → Security & Devices**.

## 4. Third-Party Integrations (GitHub & Google)
- Connecting GitHub or Google OAuth is optional and governed by those providers' terms.
- DevTrack respects GitHub API rate limits and will mark an integration as needing re-authentication rather than retrying revoked tokens.

## 5. Public Wrapped Share Links
- Creating a public Wrapped share link generates a tokenized, expiring (default 14 days), read-only URL with `X-Robots-Tag: noindex, nofollow` and private repository names masked by default.
- Anyone possessing the share URL can view the sanitized snapshot until it expires or you revoke it.

## 6. Service Availability & Free-Tier Behavior
- DevTrack is provided **"AS IS"** without warranty of uninterrupted availability. Hosted free-tier API instances (e.g., Render) may experience cold-start delays.

## 7. Termination & Data Deletion
- You may stop using DevTrack and permanently delete all your live data at any time via **Privacy Center → Danger Zone**.

## 8. Legal-Review-Needed Checklist
- [ ] Add limitation-of-liability cap, indemnification, and dispute resolution / governing venue clause.
- [ ] Clarify open-source license (`MIT`) vs hosted-service terms if self-hosting and SaaS coexist.
