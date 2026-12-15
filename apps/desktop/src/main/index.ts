import { DEVTRACK_BRIDGE_PORT } from '@devtrack/shared-types';
import { app, BrowserWindow, globalShortcut, ipcMain, screen, session } from 'electron';
import * as path from 'path';
import {
  ipcSaveConfigSchema,
  ipcSetExtensionIdsSchema,
  ipcSetPausedSchema,
} from './ipc-schemas';
import {
  generateBridgeSecret,
  loadCompanionConfig,
  saveCompanionConfig,
  type StoredCompanionConfig,
} from './secret-store';
import {
  DesktopTrackerEngine,
  type FocusTimerBridgePayload,
} from './tracker-engine';

let mainWindow: BrowserWindow | null = null;
let focusOverlayWindow: BrowserWindow | null = null;
let engine: DesktopTrackerEngine | null = null;
let currentConfig: StoredCompanionConfig | null = null;

// Single-instance lock: prevent duplicate Electron processes & port conflicts
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function hardenWindow(win: BrowserWindow): void {
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event) => {
    event.preventDefault();
  });
  win.webContents.on('will-redirect', (event) => {
    event.preventDefault();
  });
}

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
        webSecurity: true,
        allowRunningInsecureContent: false,
      },
    });
    focusOverlayWindow.setAlwaysOnTop(true, 'floating');
    hardenWindow(focusOverlayWindow);
  }

  const clock = formatTimerClock(payload.remainingSeconds ?? 0);
  const titleText = (payload.title ?? 'Deep Focus')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const statusText = payload.running ? 'IN FLOW' : 'PAUSED';
  const html = `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"></head><body style="margin:0;background:#111318;color:#F5F5F5;font-family:system-ui,-apple-system,sans-serif;-webkit-app-region:drag;overflow:hidden;border:1px solid #FF713366;border-top:2px solid #FF7133;height:100vh;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;padding:0 14px;">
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
    height: 760,
    resizable: false,
    title: 'DevTrack Desktop Companion',
    backgroundColor: '#111318',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
  });

  hardenWindow(mainWindow);
  void mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
}

if (gotSingleInstanceLock) {
  void app.whenReady().then(() => {
    // Deny all web permission requests (camera, mic, notifications, geolocation, etc.)
    session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => {
      callback(false);
    });

    if (app.isPackaged && process.platform === 'win32') {
      app.setLoginItemSettings({ openAtLogin: true });
    }

    currentConfig = loadCompanionConfig();
    engine = new DesktopTrackerEngine({
      apiUrl: currentConfig.apiUrl,
      deviceToken: currentConfig.deviceToken,
      bridgePort: DEVTRACK_BRIDGE_PORT,
      bridgeSecret: currentConfig.bridgeSecret,
      allowedWebOrigins: currentConfig.allowedWebOrigins,
      allowedExtensionIds: currentConfig.allowedExtensionIds,
      onFocusTimerUpdate: updateFocusOverlay,
    });
    engine.start();

    ipcMain.handle('tracker:get-state', () => engine?.getState());

    ipcMain.handle('tracker:set-paused', (_e, rawPaused: unknown) => {
      const paused = ipcSetPausedSchema.parse(rawPaused);
      engine?.setPaused(paused);
      return engine?.getState();
    });

    ipcMain.handle('tracker:save-config', (_e, rawCfg: unknown) => {
      const cfg = ipcSaveConfigSchema.parse(rawCfg);
      if (!currentConfig) return engine?.getState();
      currentConfig = {
        ...currentConfig,
        apiUrl: cfg.apiUrl,
        deviceToken: cfg.deviceToken || currentConfig.deviceToken,
      };
      saveCompanionConfig(currentConfig);
      engine?.updateConfig({
        apiUrl: currentConfig.apiUrl,
        deviceToken: currentConfig.deviceToken,
      });
      return engine?.getState();
    });

    ipcMain.handle('tracker:sync-now', () => engine?.syncNow(true));

    ipcMain.handle('bridge:get-pairing', () => ({
      bridgeSecret: currentConfig?.bridgeSecret ?? '',
      allowedExtensionIds: currentConfig?.allowedExtensionIds ?? [],
      port: DEVTRACK_BRIDGE_PORT,
    }));

    ipcMain.handle('bridge:rotate-secret', () => {
      if (!currentConfig) return { bridgeSecret: '' };
      currentConfig = {
        ...currentConfig,
        bridgeSecret: generateBridgeSecret(),
      };
      saveCompanionConfig(currentConfig);
      engine?.updateConfig({ bridgeSecret: currentConfig.bridgeSecret });
      return { bridgeSecret: currentConfig.bridgeSecret };
    });

    ipcMain.handle('bridge:set-extension-ids', (_e, rawIds: unknown) => {
      const cleaned = ipcSetExtensionIdsSchema.parse(rawIds);
      if (!currentConfig) return { allowedExtensionIds: [] };
      currentConfig = { ...currentConfig, allowedExtensionIds: cleaned };
      saveCompanionConfig(currentConfig);
      engine?.updateConfig({ allowedExtensionIds: cleaned });
      return { allowedExtensionIds: cleaned };
    });

    createWindow();

    // Global pause/resume privacy hotkey (Ctrl+Shift+P / Cmd+Shift+P)
    globalShortcut.register('CommandOrControl+Shift+P', () => {
      const state = engine?.getState();
      if (state) {
        engine?.setPaused(!state.isPaused);
      }
    });
  });

  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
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
}
