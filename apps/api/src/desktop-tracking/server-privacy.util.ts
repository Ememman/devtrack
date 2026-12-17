/**
 * Server-side privacy enforcement for desktop & browser segment ingestion.
 * Treats all client payloads as untrusted: re-applies sensitive-app blocklist,
 * private-title stripping, redaction, and strict field length caps.
 */

const BLOCKED_EXECUTABLES = new Set([
  '1password.exe',
  'bitwarden.exe',
  'keepass.exe',
  'keepassxc.exe',
  'lastpass.exe',
  'dashlane.exe',
  'enpass.exe',
  'nordpass.exe',
  'roboform.exe',
]);

const BLOCKED_TITLE_PATTERNS: RegExp[] = [
  /\b(inprivate|incognito|private browsing)\b/i,
  /\b(password manager|1password|bitwarden|keepass|lastpass)\b/i,
  /\b(online banking|bank login|credit card|cvv|one-time password|2fa code|otp)\b/i,
];

const STRIP_TITLE_EXECUTABLES = new Set([
  'discord.exe',
  'slack.exe',
  'teams.exe',
  'ms-teams.exe',
  'whatsapp.exe',
  'telegram.exe',
  'signal.exe',
  'outlook.exe',
  'thunderbird.exe',
]);

export const MAX_WINDOW_TITLE_LEN = 200;
export const MAX_APP_NAME_LEN = 120;
export const MAX_WORKSPACE_NAME_LEN = 120;
export const MAX_DOMAIN_LEN = 253;

export interface SanitizedSegmentPrivacy {
  blocked: boolean;
  appName: string;
  executableName?: string;
  windowTitle?: string;
  domain?: string;
  workspaceName?: string;
}

export function enforceServerPrivacy(input: {
  appName: string;
  executableName?: string;
  windowTitle?: string;
  domain?: string;
  workspaceName?: string;
}): SanitizedSegmentPrivacy {
  const execLower = (input.executableName ?? '').trim().toLowerCase();
  const rawTitle = (input.windowTitle ?? '').trim();

  if (execLower && BLOCKED_EXECUTABLES.has(execLower)) {
    return { blocked: true, appName: '' };
  }

  if (rawTitle && BLOCKED_TITLE_PATTERNS.some((rx) => rx.test(rawTitle))) {
    return { blocked: true, appName: '' };
  }

  let sanitizedTitle: string | undefined = rawTitle || undefined;
  if (execLower && STRIP_TITLE_EXECUTABLES.has(execLower)) {
    sanitizedTitle = undefined;
  } else if (sanitizedTitle) {
    // Strip bearer tokens, JWTs, or secret-like query params if ever present in titles
    sanitizedTitle = sanitizedTitle
      .replace(/eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}/g, '[REDACTED]')
      .replace(/(?:token|secret|key|password)=[^\s&]+/gi, '[REDACTED]')
      .slice(0, MAX_WINDOW_TITLE_LEN);
  }

  return {
    blocked: false,
    appName: input.appName.trim().slice(0, MAX_APP_NAME_LEN) || 'Unknown App',
    executableName: execLower ? execLower.slice(0, MAX_APP_NAME_LEN) : undefined,
    windowTitle: sanitizedTitle,
    domain: input.domain ? input.domain.trim().toLowerCase().slice(0, MAX_DOMAIN_LEN) : undefined,
    workspaceName: input.workspaceName
      ? input.workspaceName.trim().slice(0, MAX_WORKSPACE_NAME_LEN)
      : undefined,
  };
}
