const DEFAULT_DOMAINS = [
  'facebook.com',
  'www.facebook.com',
  'm.facebook.com',
  'github.com',
  'stackoverflow.com',
  'developer.mozilla.org',
  'youtube.com',
];

async function render(): Promise<void> {
  const stored = await chrome.storage.sync.get(['paused', 'domains']);
  const paused = Boolean(stored.paused);
  const domains: string[] = Array.isArray(stored.domains)
    ? (stored.domains as string[])
    : DEFAULT_DOMAINS;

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
