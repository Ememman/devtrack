# Desktop & Browser Tracking Architecture

## 1. Electron Windows Companion (`apps/desktop`)
- Runs natively on Windows (`win32`) with `contextIsolation: true`, `nodeIntegration: false`, and `sandbox: true`.
- Polls active foreground window via Win32 (`windows-tracker.ts`) every 5 seconds and batches activity segments to NestJS (`POST /api/v1/desktop/activity/batch`) every 30 seconds using `X-Device-Token`.
- Enforces the user's configured working schedule (`Asia/Manila` by default) and OS idle threshold (`powerMonitor.getSystemIdleTime()`).
- Packaged into a standalone Windows installer & portable `.exe` via `pnpm --filter @devtrack/desktop package:win`, with automatic `openAtLogin: true` for packaged builds.

## 2. Hardened Local HTTP Bridge (`127.0.0.1:47891`)
The Electron companion hosts a loopback-only HTTP bridge (`apps/desktop/src/main/local-bridge.ts`) used by:
- **Browser Extension (`apps/browser-extension`)**: sends active foreground tab hostnames to `POST /browser-event` to prevent double-counting generic browser vs website usage.
- **Web Dashboard (`apps/web`)**: pushes active Focus Timer state to `POST /focus-timer` to render the native always-on-top Windows focus overlay.

### Security Controls
1. **Loopback-Only Binding:** Listens strictly on `127.0.0.1:47891` (never `0.0.0.0`).
2. **Per-Install Random Secret (`X-DevTrack-Bridge-Secret`):** Generated on first run (`dt_br_` + 48 hex chars), encrypted at rest using Electron `safeStorage` (Windows DPAPI), verified with `crypto.timingSafeEqual`, and rotatable from the Companion UI.
3. **DNS Rebinding Protection (`Host` Validation):** Rejects any request whose `Host` header is not `127.0.0.1[:port]` or `localhost[:port]` (`403 Forbidden`).
4. **Strict Origin Allow-List & CORS:** Never emits `Access-Control-Allow-Origin: *`. Only allows configured DevTrack web origins (`https://devtrack-dun-gamma.vercel.app`, `http://localhost:3000`, `http://127.0.0.1:3000`) and Chrome/Edge extension origins (with optional 32-character Extension ID pinning).
5. **Private Network Access (PNA) Preflight:** Responds to `OPTIONS` preflight requests from allow-listed HTTPS origins with `Access-Control-Allow-Private-Network: true` and `Vary: Origin`.
6. **Rate Limiting & Payload Validation:** Fixed-window rate limiter (`120 req/min` → `429 Too Many Requests`), `8 KB` body cap (`413 Payload Too Large`), and strict Zod schema validation (`@devtrack/validation`) on every payload (`400 Bad Request`).
7. **Graceful Degradation:** If Electron is offline or a privacy browser blocks HTTPS → `127.0.0.1` calls, the Web Dashboard silently degrades without breaking Focus Sessions or dashboard analytics.

### Pairing Steps
1. Open the **DevTrack Desktop Companion** and copy the **Bridge Pairing Secret** from the *Local Bridge Pairing* card.
2. In the **Chrome/Edge Extension popup**, paste the secret under *Companion Pairing* and click **Save & Verify Pairing** (stored in `chrome.storage.local`, never synced to cloud). Optionally copy your 32-char Extension ID back into the Companion's *Pinned Extension ID* field.
3. In **DevTrack Web → Settings → Devices → Local Companion Bridge Pairing**, paste the secret and click **Save & Verify Pairing**.


## 3. Privacy Filter, Offline Queue & System Tray (Phases 1–3)
- **Local Privacy Filter (`apps/desktop/src/main/privacy-filter.ts`)**: Runs *before* any segment enters memory or network. Blocks password managers (1Password, Bitwarden, KeePass, etc.), banking/incognito/OTP titles, strips window titles for messaging/email apps (Discord, Slack, Teams, WhatsApp, Outlook), and supports custom regex redaction.
- **Global Pause Hotkey**: `Ctrl+Shift+P` (`Cmd+Shift+P` on macOS) immediately toggles tracking pause/resume.
- **Persistent Offline Queue (`apps/desktop/src/main/offline-queue.ts`)**: Disk-backed atomic queue (`queue.json` via `.tmp` + rename), jittered exponential backoff on network/5xx errors, `X-Idempotency-Key` batch headers, and automatic `serverTime` clock-skew correction (>15s drift).
- **Windows System Tray**: Closing the window minimizes to the Windows notification tray (**Open DevTrack**, **Pause/Resume Tracking**, **Sync Now**, **Quit**).
- **Automated Releases**: Pushing a `v*` git tag triggers `.github/workflows/release-desktop.yml` to build and publish the Windows installer to GitHub Releases.
