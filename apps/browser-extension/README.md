# DevTrack Browser Extension (`apps/browser-extension`)

Scheduled for **Phase 5 — Browser Extension**.

## Planned Responsibilities
- Chrome & Microsoft Edge Manifest V3 extension written in TypeScript.
- Tracks active website hostnames (e.g., `facebook.com`, `github.com`, `stackoverflow.com`) only when the tab is active and the browser window is in the foreground.
- Coordinates with `@devtrack/desktop` to prevent double-counting generic browser time and domain time.
- Respects privacy: minimum required permissions, no incognito tracking by default, never collects page contents, messages, or passwords.
