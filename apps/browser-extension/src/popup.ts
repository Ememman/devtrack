export {};

const DEFAULT_DOMAINS = [
  'facebook.com',
  'www.facebook.com',
  'm.facebook.com',
  'github.com',
  'stackoverflow.com',
  'developer.mozilla.org',
  'youtube.com',
];

const BRIDGE_HEALTH_URL = 'http://127.0.0.1:47891/bridge-health';
const BRIDGE_SECRET_HEADER = 'X-DevTrack-Bridge-Secret';

async function verifyBridgeSecret(secret: string): Promise<'paired' | 'invalid' | 'offline'> {
  if (!secret) return 'offline';
  try {
    const res = await fetch(BRIDGE_HEALTH_URL, {
      method: 'GET',
      headers: { [BRIDGE_SECRET_HEADER]: secret },
    });
    if (res.ok) return 'paired';
    if (res.status === 401 || res.status === 403) return 'invalid';
    return 'offline';
  } catch {
    return 'offline';
  }
}

function setBridgeStatus(status: 'paired' | 'invalid' | 'offline' | 'unpaired'): void {
  const el = document.getElementById('bridgeStatus');
  if (!el) return;
  if (status === 'paired') {
    el.textContent = 'Bridge Paired';
    el.style.color = '#35C98A';
  } else if (status === 'invalid') {
    el.textContent = 'Invalid Bridge Secret';
    el.style.color = '#F06464';
  } else if (status === 'unpaired') {
    el.textContent = 'Not Paired (paste secret from Electron)';
    el.style.color = '#F5B942';
  } else {
    el.textContent = 'Companion Offline';
    el.style.color = '#A0A6B2';
  }
}

async function render(): Promise<void> {
  const [syncStored, localStored] = await Promise.all([
    chrome.storage.sync.get(['paused', 'domains']),
    chrome.storage.local.get(['bridgeSecret']),
  ]);

  const paused = Boolean(syncStored.paused);
  const domains: string[] = Array.isArray(syncStored.domains)
    ? (syncStored.domains as string[])
    : DEFAULT_DOMAINS;
  const bridgeSecret =
    typeof localStored.bridgeSecret === 'string' ? localStored.bridgeSecret : '';

  const secretInput = document.getElementById('bridgeSecretInput') as HTMLInputElement | null;
  if (secretInput && !secretInput.value) {
    secretInput.value = bridgeSecret;
  }

  const extIdEl = document.getElementById('extIdText');
  if (extIdEl && chrome.runtime?.id) {
    extIdEl.textContent = `Extension ID: ${chrome.runtime.id}`;
  }

  if (!bridgeSecret) {
    setBridgeStatus('unpaired');
  } else {
    const st = await verifyBridgeSecret(bridgeSecret);
    setBridgeStatus(st);
  }

  const toggleBtn = document.getElementById('toggleBtn');
  if (toggleBtn) {
    toggleBtn.textContent = paused ? 'Resume Tracking' : 'Pause Tracking';
  }

  const list = document.getElementById('domainList');
  if (list) {
    list.innerHTML = '';
    for (const d of domains) {
      const li = document.createElement('li');
      li.textContent = d;
      list.appendChild(li);
    }
  }
}

document.getElementById('pairBtn')?.addEventListener('click', async () => {
  const secretInput = document.getElementById('bridgeSecretInput') as HTMLInputElement | null;
  const secret = secretInput?.value.trim() ?? '';
  await chrome.storage.local.set({ bridgeSecret: secret });
  if (!secret) {
    setBridgeStatus('unpaired');
    return;
  }
  const st = await verifyBridgeSecret(secret);
  setBridgeStatus(st);
});

document.getElementById('toggleBtn')?.addEventListener('click', async () => {
  const stored = await chrome.storage.sync.get(['paused']);
  await chrome.storage.sync.set({ paused: !Boolean(stored.paused) });
  await render();
});

document.getElementById('addBtn')?.addEventListener('click', async () => {
  const input = document.getElementById('domainInput') as HTMLInputElement | null;
  const val = input?.value.trim().toLowerCase();
  if (!val) return;
  const stored = await chrome.storage.sync.get(['domains']);
  const domains: string[] = Array.isArray(stored.domains)
    ? (stored.domains as string[])
    : [...DEFAULT_DOMAINS];
  if (!domains.includes(val)) {
    domains.push(val);
    await chrome.storage.sync.set({ domains });
  }
  if (input) input.value = '';
  await render();
});

void render();
