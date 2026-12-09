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

async function getSettings(): Promise<{ paused: boolean; domains: string[] }> {
  const stored = await chrome.storage.sync.get(['paused', 'domains']);
  return {
    paused: Boolean(stored.paused),
    domains: Array.isArray(stored.domains)
      ? (stored.domains as string[])
      : DEFAULT_AUTHORIZED_DOMAINS,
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
  const { paused, domains } = await getSettings();
  if (paused) return;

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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ domain: hostname, browserName }),
    });
  } catch {
    // Desktop companion may be offline; fail silently without throwing
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create('devtrack-heartbeat', { periodInMinutes: 0.15 });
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
