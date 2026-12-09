# Desktop & Browser Activity Tracking Specification (Phases 4–5)

> Status: **Planned for Phases 4–5** (not implemented in Phase 1).

## Core Principles
- **Independent Desktop Process**: Electron (`apps/desktop`) runs independently of the browser and Next.js web dashboard.
- **Foreground-Only Active Time**: Usage is calculated strictly from the active foreground window — never merely from running background processes.
- **Mutually Exclusive Time Accounting**: Background Spotify playback while coding in VS Code does not double-count active hours and is never automatically penalized as distraction.
- **Idle Detection**: Default 5-minute threshold using Windows OS idle APIs + lock/sleep/wake listeners. Idle time is never classified as productive or distracting.
- **Working Schedule (`Asia/Manila`)**:
  - Monday: 08:00 – 17:00
  - Tuesday – Friday: 09:00 – 18:00
  - Saturday & Sunday: Disabled
- **Browser Coordination (Phase 5)**: The Chrome/Edge Manifest V3 extension tracks only active foreground tabs on authorized domains and coordinates with Electron to prevent double-counting generic browser usage and website usage.
- **Privacy Guarantees**: Never capture keystrokes, typed input, screenshots, screen recordings, passwords, private messages, or source code contents.
