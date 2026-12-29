import * as vscode from 'vscode';
import {
  HEARTBEAT_THROTTLE_MS,
  IdeTelemetryTracker,
  readGitBranchFromWorkspace,
} from './telemetry-core';

const SECRET_KEY_API_TOKEN = 'devtrack.pat';
const STATE_KEY_BUFFER = 'devtrack.ideBuffer';

export function activate(context: vscode.ExtensionContext): void {
  const initialBuffer = context.globalState.get<ReturnType<IdeTelemetryTracker['getBuffered']>>(
    STATE_KEY_BUFFER,
    [],
  );
  const tracker = new IdeTelemetryTracker(initialBuffer);

  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBar.command = 'devtrack.togglePause';
  const updateStatusBar = () => {
    if (tracker.isPaused()) {
      statusBar.text = '$(debug-pause) DevTrack: Paused';
      statusBar.tooltip = 'Click to resume DevTrack IDE telemetry';
    } else {
      const act = tracker.getActive();
      const suffix = act ? `${act.language}${act.branch ? ` · ${act.branch}` : ''}` : 'Ready';
      statusBar.text = `$(pulse) DevTrack: ${suffix}`;
      statusBar.tooltip = 'DevTrack metadata-only telemetry (click to pause)';
    }
    statusBar.show();
  };

  let lastCaptureAtMs = 0;
  let lastDocKey = '';
  let cachedBranch: { path: string; value: string | null; atMs: number } | null = null;

  const captureFromDocument = (doc: vscode.TextDocument | undefined, force = false) => {
    if (!doc || doc.isUntitled) return;
    const folder = vscode.workspace.getWorkspaceFolder(doc.uri);
    const workspaceName = folder?.name ?? 'untitled';
    const docKey = `${workspaceName}:${doc.languageId}`;
    const nowMs = Date.now();
    if (!force && docKey === lastDocKey && nowMs - lastCaptureAtMs < HEARTBEAT_THROTTLE_MS) {
      return;
    }
    lastCaptureAtMs = nowMs;
    lastDocKey = docKey;

    const cfg = vscode.workspace.getConfiguration('devtrack');
    const trackBranch = cfg.get<boolean>('trackBranch', true);
    let branch: string | null = null;
    if (trackBranch && folder) {
      const fsPath = folder.uri.fsPath;
      if (cachedBranch && cachedBranch.path === fsPath && nowMs - cachedBranch.atMs < 30_000) {
        branch = cachedBranch.value;
      } else {
        branch = readGitBranchFromWorkspace(fsPath);
        cachedBranch = { path: fsPath, value: branch, atMs: nowMs };
      }
    }

    tracker.recordHeartbeat(
      {
        workspaceName,
        language: doc.languageId,
        branch,
      },
      nowMs,
    );
    updateStatusBar();
  };

  const syncBuffer = async (notify = false, forceFlush = false) => {
    if (forceFlush) {
      tracker.flushActive();
    } else {
      tracker.flushIfIdleOrLong();
    }
    const batch = tracker.drainBatch(50);
    await context.globalState.update(STATE_KEY_BUFFER, tracker.getBuffered());
    if (batch.length === 0) {
      if (notify) void vscode.window.showInformationMessage('DevTrack: Nothing queued to sync.');
      return;
    }

    const token = await context.secrets.get(SECRET_KEY_API_TOKEN);
    if (!token) {
      if (notify) {
        void vscode.window.showWarningMessage(
          'DevTrack: Configure a Personal Access Token (write:ide scope) via "DevTrack: Configure API Key".',
        );
      }
      return;
    }

    const apiUrl = vscode.workspace
      .getConfiguration('devtrack')
      .get<string>('apiUrl', 'https://devtrack-vqsz.onrender.com/api/v1')
      .replace(/\/+$/, '');

    try {
      const res = await fetch(`${apiUrl}/ide-telemetry/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ segments: batch }),
      });

      if (res.ok) {
        tracker.acknowledgeBatch(batch.length);
        await context.globalState.update(STATE_KEY_BUFFER, tracker.getBuffered());
        if (notify) {
          void vscode.window.showInformationMessage(`DevTrack: Synced ${batch.length} IDE segment(s).`);
        }
      } else if (notify) {
        void vscode.window.showWarningMessage(`DevTrack sync failed (HTTP ${res.status}).`);
      }
    } catch {
      if (notify) {
        void vscode.window.showWarningMessage('DevTrack: Offline — segments stay queued locally.');
      }
    }
  };

  context.subscriptions.push(
    statusBar,
    vscode.window.onDidChangeActiveTextEditor((ed) => captureFromDocument(ed?.document, true)),
    vscode.workspace.onDidChangeTextDocument((e) => captureFromDocument(e.document, false)),
    vscode.window.onDidChangeWindowState((state) => {
      if (!state.focused) tracker.flushActive();
    }),
    vscode.commands.registerCommand('devtrack.configureApiKey', async () => {
      const token = await vscode.window.showInputBox({
        prompt: 'Enter your DevTrack Personal Access Token (dt_pat_* with write:ide scope)',
        password: true,
        placeHolder: 'dt_pat_...',
      });
      if (!token) return;
      await context.secrets.store(SECRET_KEY_API_TOKEN, token.trim());
      void vscode.window.showInformationMessage('DevTrack API key saved securely in OS keychain.');
    }),
    vscode.commands.registerCommand('devtrack.togglePause', () => {
      tracker.setPaused(!tracker.isPaused());
      updateStatusBar();
    }),
    vscode.commands.registerCommand('devtrack.syncNow', () => void syncBuffer(true, true)),
  );

  const flushTimer = setInterval(() => {
    void syncBuffer(false);
  }, 60_000);

  context.subscriptions.push({
    dispose: () => {
      clearInterval(flushTimer);
      tracker.flushActive();
      void context.globalState.update(STATE_KEY_BUFFER, tracker.getBuffered());
    },
  });

  captureFromDocument(vscode.window.activeTextEditor?.document);
  updateStatusBar();
}

export function deactivate(): void {
  // Handled via context.subscriptions disposables
}
