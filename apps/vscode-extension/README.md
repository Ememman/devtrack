# DevTrack VS Code Extension (`@devtrack/vscode-extension`)

Privacy-first VS Code companion for DevTrack.

## What Is Collected (Strictly Opt-In)
- Workspace folder basename (never full local paths)
- Active editor `languageId` (e.g. `typescript`, `python`, `css`)
- Current Git branch name (optional, toggleable via `devtrack.trackBranch`)
- Active coding duration with a 2-minute idle cutoff

**Never collected:** source code, file contents, file names, keystrokes, or screenshots.

## Setup
1. Enable **IDE / VS Code Telemetry** in DevTrack **Privacy Center** (`/privacy`).
2. Create a Personal Access Token (`dt_pat_*`) with the `write:ide` scope in **Settings → Security & Access**.
3. Run `pnpm --filter @devtrack/vscode-extension build`, load in VS Code (or package via `vsce package`), then run Command Palette → **`DevTrack: Configure API Key`**.
