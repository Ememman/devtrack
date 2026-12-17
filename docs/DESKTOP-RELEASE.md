# DevTrack Desktop & Browser Extension Release Guide (`DESKTOP-RELEASE.md`)

## 1. Electron Desktop Companion (`apps/desktop`)

### Auto-Update Channels & Windows Code Signing
- **Publisher**: GitHub Releases via `.github/workflows/release-desktop.yml` on `v*` tags (`electron-builder` NSIS installer + portable `.exe` + `latest.yml` + `SHA256SUMS.txt`).
- **Update Channels**:
  - `latest`: Stable semver tags (`v1.0.0`, `v1.1.0`).
  - `beta`: Pre-release tags (`v1.1.0-beta.1`) when `autoUpdater.allowPrerelease = true`.
- **Windows Code Signing Plan**:
  1. Provision an OV/EV Authenticode certificate (or Azure Trusted Signing / DigiCert KeyLocker) to eliminate Windows SmartScreen warnings.
  2. Store base64 PFX in `CSC_LINK` and password in `CSC_KEY_PASSWORD` in GitHub Repository → Settings → Secrets, and uncomment the `env:` block in `.github/workflows/release-desktop.yml`.
  3. `verifyUpdateCodeSignature: true` is already enabled in `apps/desktop/package.json`.

### Lifecycle, Power, Multi-Monitor & Media Idle Behavior
- **Single-Instance Lock**: `app.requestSingleInstanceLock()` focuses the existing window on duplicate launch.
- **Crash Reporter**: `crashReporter.start({ uploadToServer: false, compress: true })` writes local minidumps without uploading PII.
- **Launch at Login**: Toggleable from the Windows System Tray menu (`app.setLoginItemSettings`).
- **Sleep / Resume / Lock / RDP**: `powerMonitor` listens to `suspend`, `resume`, `lock-screen`, `unlock-screen`; active segments close immediately on lock/suspend so locked/sleeping time is never counted as active. RDP sessions run under the active Windows user desktop and report foreground windows normally when unlocked.
- **Multi-Monitor & Fullscreen**: Win32 `GetForegroundWindow()` tracks the single focused window across any monitor, including fullscreen apps.
- **Idle While Media Plays**: `powerMonitor.getSystemIdleTime()` measures HID input (keyboard/mouse) only, so passive video/music playback without user input accurately transitions to `idle` after `idleThresholdMinutes` (never counted as productive or distracting).

### Offline Queue & Device Token Security
- **Schema v1 (`{ version: 1, items }`)**: Auto-migrates legacy raw JSON arrays, evicts segments >30 days old, caps at 5,000 items, backs up corrupt files to `queue.json.corrupt`, and quarantines rejected `400`/`422` batches to `queue.json.quarantine.json`.
- **Device Token Revocation**: On `HTTP 401`, `DesktopTrackerEngine` sets `tokenRevoked = true` and stops blind retries until a newly registered token is saved. Theft detection: review `devices.lastHeartbeatAt` & `auditlogs` in Settings → Devices and revoke immediately if unexpected activity occurs.

---

## 2. Chrome & Edge MV3 Extension (`apps/browser-extension`)

### Minimal Permissions Audit
- `tabs`: Read active tab hostname (`new URL(tab.url).hostname`) — never reads page DOM, cookies, or form inputs.
- `idle`: Pause reporting when user is idle (`chrome.idle.queryState(300)`).
- `storage`: Store allow-listed domains (`storage.sync`) and local bridge secret (`storage.local`, never cloud-synced).
- `alarms`: MV3-compliant 30s (`0.5m`) heartbeat registered on both `onInstalled` and `onStartup`, plus `tabs.onActivated`, `tabs.onUpdated`, and `windows.onFocusChanged`.
- `host_permissions`: Strictly `http://127.0.0.1:47891/*` (no `<all_urls>`).
- **Incognito**: `if (tab.incognito) return;` — private browsing is never tracked.

### Chrome Web Store / Edge Add-ons Readiness Checklist
- [ ] Privacy Policy URL hosted at `https://devtrack-dun-gamma.vercel.app/privacy`
- [ ] 128×128, 48×48, 16×16 PNG icons + 1280×800 store screenshots + single-purpose description
- [ ] Justification for `tabs` permission ("Reads active tab hostname against user-configured allow-list only; zero content scripts")
- [ ] Zip `apps/browser-extension/dist/` via `pnpm --filter @devtrack/browser-extension build`

### Firefox Feasibility Note
- Firefox supports MV3 with minor manifest adjustments: add `browser_specific_settings.gecko.id`, use `background.scripts` (Firefox MV3 event pages) or `webextension-polyfill`, and keep the same `http://127.0.0.1:47891/*` host permission. Zero backend changes required.

---

## 3. Spike (Design Only): Cross-Platform `PlatformTracker` Interface (macOS / Linux)

```ts
export interface ForegroundWindowSample {
  appName: string;
  executableName: string;
  windowTitle?: string;
  workspaceName?: string;
  isFullscreen?: boolean;
}

export interface PlatformTracker {
  readonly platform: 'win32' | 'darwin' | 'linux';
  getForegroundWindow(): Promise<ForegroundWindowSample | null>;
  getSystemIdleSeconds(): Promise<number>;
  checkPermissions(): Promise<{ granted: boolean; instructions?: string }>;
}
```

- **Windows (`win32`)**: Current `Win32Tracker` (`GetForegroundWindow` + `powerMonitor.getSystemIdleTime()`).
- **macOS (`darwin`)**: Native helper using `NSWorkspace.shared.frontmostApplication` + `CGWindowListCopyWindowInfo` (requires macOS **Screen Recording** permission for window titles; gracefully degrades to app-name-only if denied) and `CGEventSourceSecondsSinceLastEventType`.
- **Linux (`linux`)**:
  - **X11**: `xdotool getactivewindow` / `_NET_ACTIVE_WINDOW` + `xprintidle`.
  - **Wayland**: No universal unprivileged window-title API (by design); requires compositor-specific bridges (GNOME Shell extension / Sway `swaymsg -t get_tree` / Hyprland `hyprctl activewindow -j`) and `org.freedesktop.ScreenSaver` DBus for idle time.
