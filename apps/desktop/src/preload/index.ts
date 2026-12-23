import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('devtrackDesktop', {
  getState: () => ipcRenderer.invoke('tracker:get-state'),
  setPaused: (paused: boolean) => ipcRenderer.invoke('tracker:set-paused', paused),
  saveConfig: (cfg: { apiUrl: string; deviceToken: string }) =>
    ipcRenderer.invoke('tracker:save-config', cfg),
  syncNow: () => ipcRenderer.invoke('tracker:sync-now'),
  getBridgePairing: () => ipcRenderer.invoke('bridge:get-pairing'),
  rotateBridgeSecret: () => ipcRenderer.invoke('bridge:rotate-secret'),
  setAllowedExtensionIds: (ids: string[]) =>
    ipcRenderer.invoke('bridge:set-extension-ids', ids),
  resetAllowedExtensionIds: () =>
    ipcRenderer.invoke('bridge:reset-extension-ids'),
});
