export {};

const DEFAULT_AUTHORIZED_DOMAINS = [
  'facebook.com',
  'www.facebook.com',
  'm.facebook.com',
  'github.com',
  'stackoverflow.com',
  'developer.mozilla.org',
  'youtube.com',
];

const COMPANION_BRIDGE_URL = 'http://127.0.0.1:47891/browser-event';
const BRIDGE_SECRET_HEADER = 'X-DevTrack-Bridge-Secret';

async function getSettings(): Promise<{
  paused: boolean;
  domains: string[];
  bridgeSecret: string;
}> {
  const [syncStored, localStored] = await Promise.all([
    chrome.storage.sync.get(['paused', 'domains']),
    chrome.storage.local.get(['bridgeSecret']),
  ]);
  return {
    paused: Boolean(syncStored.paused),
    domains: Array.isArray(syncStored.domains)
      ? (syncStored.domains as string[])
      : DEFAULT_AUTHORIZED_DOMAINS,
    bridgeSecret:
      typeof localStored.bridgeSecret === 'string'
        ? localStored.bridgeSecret.trim()
        : '',
  };
}

function isDomainAuthorized(hostname: string, allowed: string[]): boolean {
  const lower = hostname.toLowerCase();
  return allowed.some((d) => {
    const clean = d.toLowerCase().trim();
    return lower === clean || lower.endsWith(`.${clean}`);
  });
}

async function reportActiveTab(): Promise<void> {
  const { paused, domains, bridgeSecret } = await getSettings();
  if (paused || !bridgeSecret) return;

  const idleState = await chrome.idle.queryState(300);
  if (idleState !== 'active') return;

  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab || !tab.url || tab.incognito) return;

  let hostname: string;
  try {
    hostname = new URL(tab.url).hostname.toLowerCase();
  } catch {
    return;
  }

  if (!isDomainAuthorized(hostname, domains)) return;

  const browserName = navigator.userAgent.includes('Edg/')
    ? 'Microsoft Edge'
    : 'Google Chrome';

  try {
    await fetch(COMPANION_BRIDGE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        [BRIDGE_SECRET_HEADER]: bridgeSecret,
      },
      body: JSON.stringify({ domain: hostname, browserName }),
    });
  } catch {
    // Desktop companion may be offline or unpaired; fail silently without throwing
  }
}

function ensureHeartbeatAlarm(): void {
  // Chrome MV3 enforces >= 0.5m (30s) minimum alarm interval
  chrome.alarms.create('devtrack-heartbeat', { periodInMinutes: 0.5 });
}

chrome.runtime.onInstalled.addListener(() => {
  ensureHeartbeatAlarm();
});

chrome.runtime.onStartup.addListener(() => {
  ensureHeartbeatAlarm();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'devtrack-heartbeat') {
    void reportActiveTab();
  }
});

chrome.tabs.onActivated.addListener(() => {
  void reportActiveTab();
});

chrome.tabs.onUpdated.addListener((_tabId, changeInfo) => {
  if (changeInfo.url || changeInfo.status === 'complete') {
    void reportActiveTab();
  }
});

chrome.windows.onFocusChanged.addListener((windowId) => {
  if (windowId !== chrome.windows.WINDOW_ID_NONE) {
    void reportActiveTab();
  }
});
