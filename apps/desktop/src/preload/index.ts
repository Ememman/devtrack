import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('devtrackDesktop', {
  getState: () => ipcRenderer.invoke('tracker:get-state'),
  setPaused: (paused: boolean) => ipcRenderer.invoke('tracker:set-paused', paused),
  saveConfig: (cfg: { apiUrl: string; deviceToken: string }) =>
    ipcRenderer.invoke('tracker:save-config', cfg),
  syncNow: () => ipcRenderer.invoke('tracker:sync-now'),
});
