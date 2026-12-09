import { app, BrowserWindow, ipcMain } from 'electron';
import * as fs from 'fs';
import * as path from 'path';
import { DesktopTrackerEngine } from './tracker-engine';

const CONFIG_FILE = path.join(app.getPath('userData'), 'devtrack-companion.json');

function loadSavedConfig(): { apiUrl: string; deviceToken: string } {
  try {
    const raw = fs.readFileSync(CONFIG_FILE, 'utf8');
    return JSON.parse(raw) as { apiUrl: string; deviceToken: string };
  } catch {
    return {
      apiUrl: process.env.DEVTRACK_API_URL ?? 'http://localhost:4000/api/v1',
      deviceToken: process.env.DEVTRACK_DEVICE_TOKEN ?? '',
    };
  }
}

function saveConfig(cfg: { apiUrl: string; deviceToken: string }): void {
  fs.mkdirSync(path.dirname(CONFIG_FILE), { recursive: true });
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2), 'utf8');
}

let mainWindow: BrowserWindow | null = null;
let engine: DesktopTrackerEngine | null = null;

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
  const saved = loadSavedConfig();
  engine = new DesktopTrackerEngine({
    apiUrl: saved.apiUrl,
    deviceToken: saved.deviceToken,
    bridgePort: 47891,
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
  engine?.stop();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
