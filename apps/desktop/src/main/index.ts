import { app, BrowserWindow, ipcMain, screen } from 'electron';
import * as fs from 'fs';
import * as path from 'path';
import {
  DesktopTrackerEngine,
  type FocusTimerBridgePayload,
} from './tracker-engine';

const CONFIG_FILE = path.join(app.getPath('userData'), 'devtrack-companion.json');

function loadSavedConfig(): { apiUrl: string; deviceToken: string } {
  try {
    const raw = fs.readFileSync(CONFIG_FILE, 'utf8');
    return JSON.parse(raw) as { apiUrl: string; deviceToken: string };
  } catch {
    return {
      apiUrl: process.env.DEVTRACK_API_URL ?? 'https://devtrack-vqsz.onrender.com/api/v1',
      deviceToken: process.env.DEVTRACK_DEVICE_TOKEN ?? '',
    };
  }
}

function saveConfig(cfg: { apiUrl: string; deviceToken: string }): void {
  fs.mkdirSync(path.dirname(CONFIG_FILE), { recursive: true });
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2), 'utf8');
}

let mainWindow: BrowserWindow | null = null;
let focusOverlayWindow: BrowserWindow | null = null;
let engine: DesktopTrackerEngine | null = null;

function formatTimerClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function updateFocusOverlay(payload: FocusTimerBridgePayload): void {
  if (!payload.active) {
    if (focusOverlayWindow && !focusOverlayWindow.isDestroyed()) {
      focusOverlayWindow.close();
    }
    focusOverlayWindow = null;
    return;
  }

  if (!focusOverlayWindow || focusOverlayWindow.isDestroyed()) {
    const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize;
    focusOverlayWindow = new BrowserWindow({
      width: 268,
      height: 82,
      x: sw - 284,
      y: sh - 98,
      frame: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      resizable: false,
      movable: true,
      transparent: false,
      backgroundColor: '#111318',
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });
    focusOverlayWindow.setAlwaysOnTop(true, 'floating');
  }

  const clock = formatTimerClock(payload.remainingSeconds ?? 0);
  const titleText = (payload.title ?? 'Deep Focus')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const statusText = payload.running ? 'IN FLOW' : 'PAUSED';
  const html = `<!doctype html><html><body style="margin:0;background:#111318;color:#F5F5F5;font-family:system-ui,-apple-system,sans-serif;-webkit-app-region:drag;overflow:hidden;border:1px solid #FF713366;border-top:2px solid #FF7133;height:100vh;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;padding:0 14px;">
    <div style="min-width:0;padding-right:8px;">
      <div style="font-size:9px;font-weight:700;letter-spacing:0.12em;color:#FF8957;">DEVTRACK · ${statusText}</div>
      <div style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:140px;margin-top:2px;">${titleText}</div>
    </div>
    <div style="font-family:ui-monospace,Consolas,monospace;font-size:24px;font-weight:800;color:#FFFFFF;">${clock}</div>
  </body></html>`;

  void focusOverlayWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 480,
    height: 620,
    resizable: false,
    title: 'DevTrack Desktop Companion',
    backgroundColor: '#111318',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  void mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
}

void app.whenReady().then(() => {
  // Automatically start packaged Windows app on OS login so no terminal command is needed
  if (app.isPackaged && process.platform === 'win32') {
    app.setLoginItemSettings({ openAtLogin: true });
  }

  const saved = loadSavedConfig();
  engine = new DesktopTrackerEngine({
    apiUrl: saved.apiUrl,
    deviceToken: saved.deviceToken,
    bridgePort: 47891,
    onFocusTimerUpdate: updateFocusOverlay,
  });
  engine.start();

  ipcMain.handle('tracker:get-state', () => engine?.getState());
  ipcMain.handle('tracker:set-paused', (_e, paused: boolean) => {
    engine?.setPaused(paused);
    return engine?.getState();
  });
  ipcMain.handle(
    'tracker:save-config',
    (_e, cfg: { apiUrl: string; deviceToken: string }) => {
      saveConfig(cfg);
      engine?.updateConfig(cfg);
      return engine?.getState();
    },
  );
  ipcMain.handle('tracker:sync-now', () => engine?.syncNow());

  createWindow();
});

app.on('before-quit', () => {
  if (focusOverlayWindow && !focusOverlayWindow.isDestroyed()) {
    focusOverlayWindow.close();
  }
  engine?.stop();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
