# DevTrack Desktop Companion (`apps/desktop`)

Scheduled for **Phase 4 — Electron Desktop Companion**.

## Planned Responsibilities
- Runs independently of the browser and Next.js dashboard on Windows.
- Detects foreground active windows (VS Code, Spotify, Discord, browsers, and custom apps) via supported Windows native APIs.
- Detects idle time (default 5-minute threshold) and Windows lock/sleep/wake events.
- Enforces the configured working schedule (default `Asia/Manila`: Mon 08:00–17:00, Tue–Fri 09:00–18:00, Sat–Sun disabled).
- Batches and synchronizes mutually exclusive activity segments to `@devtrack/api`.
- Uses secure Electron configuration: `contextIsolation: true`, `nodeIntegration: false`, preload bridge, and sandboxed renderer.
