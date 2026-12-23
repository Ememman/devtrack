let currentPaused = false;

async function refresh() {
  const state = await window.devtrackDesktop.getState();
  if (!state) return;
  currentPaused = state.isPaused;
  document.getElementById('statusBadge').textContent = state.status.replaceAll('_', ' ');
  document.getElementById('activeApp').textContent = 'Active App: ' + (state.activeApp || '—');
  document.getElementById('pendingCount').textContent = 'Queued segments: ' + state.pendingSegments;
  document.getElementById('pauseBtn').textContent = state.isPaused ? 'Resume Tracking' : 'Pause Tracking';
  if (state.apiUrl) document.getElementById('apiUrl').value = state.apiUrl;
}

async function loadBridge() {
  const pairing = await window.devtrackDesktop.getBridgePairing();
  if (!pairing) return;
  document.getElementById('bridgeSecret').value = pairing.bridgeSecret || '';
  document.getElementById('extIds').value = (pairing.allowedExtensionIds || []).join(', ');
}

document.getElementById('pauseBtn')?.addEventListener('click', async () => {
  await window.devtrackDesktop.setPaused(!currentPaused);
  await refresh();
});

document.getElementById('syncBtn')?.addEventListener('click', async () => {
  const res = await window.devtrackDesktop.syncNow();
  document.getElementById('feedback').textContent = res.error
    ? 'Sync error: ' + res.error
    : 'Synced ' + res.synced + ' segments.';
  await refresh();
});

document.getElementById('saveBtn')?.addEventListener('click', async () => {
  try {
    await window.devtrackDesktop.saveConfig({
      apiUrl: document.getElementById('apiUrl').value.trim(),
      deviceToken: document.getElementById('deviceToken').value.trim(),
    });
    document.getElementById('feedback').textContent = 'Connection saved.';
    await refresh();
  } catch (err) {
    document.getElementById('feedback').textContent =
      'Invalid configuration: ' + (err && err.message ? err.message : 'Check API URL');
  }
});

document.getElementById('copyBridgeBtn')?.addEventListener('click', async () => {
  const val = document.getElementById('bridgeSecret').value;
  if (!val) return;
  await navigator.clipboard.writeText(val);
  document.getElementById('bridgeFeedback').textContent = 'Bridge secret copied.';
});

document.getElementById('rotateBridgeBtn')?.addEventListener('click', async () => {
  const res = await window.devtrackDesktop.rotateBridgeSecret();
  document.getElementById('bridgeSecret').value = res.bridgeSecret || '';
  document.getElementById('bridgeFeedback').textContent =
    'Secret rotated. Re-pair extension & web settings.';
});

document.getElementById('saveExtBtn')?.addEventListener('click', async () => {
  try {
    const raw = document.getElementById('extIds').value;
    const ids = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await window.devtrackDesktop.setAllowedExtensionIds(ids);
    document.getElementById('extIds').value = (res.allowedExtensionIds || []).join(', ');
    document.getElementById('bridgeFeedback').textContent = 'Extension allow-list updated.';
  } catch (err) {
    document.getElementById('bridgeFeedback').textContent =
      'Invalid Extension ID (must be 32 chars a-p).';
  }
});

document.getElementById('resetExtBtn')?.addEventListener('click', async () => {
  await window.devtrackDesktop.resetAllowedExtensionIds();
  document.getElementById('extIds').value = '';
  document.getElementById('bridgeFeedback').textContent =
    'Pinned extension cleared. The next authenticated extension will auto-pin.';
});

void refresh();
void loadBridge();
setInterval(() => void refresh(), 3000);
