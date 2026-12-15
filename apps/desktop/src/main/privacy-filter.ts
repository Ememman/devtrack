export interface PrivacyFilterConfig {
  /** Executable names (lowercase) that are never tracked at all */
  blockedExecutables: string[];
  /** Executable names (lowercase) whose window titles are always stripped (duration/app still tracked) */
  neverRecordTitleExecutables: string[];
  /** Custom regex strings applied to window titles to redact sensitive substrings */
  titleRedactionPatterns: string[];
  /** Block segments whose title matches sensitive banking/auth/incognito keywords */
  blockSensitiveKeywords: boolean;
}

export const DEFAULT_BLOCKED_EXECUTABLES = [
  '1password.exe',
  'bitwarden.exe',
  'keepass.exe',
  'keepassxc.exe',
  'dashlane.exe',
  'lastpass.exe',
  'roboform.exe',
  'enpass.exe',
  'nordpass.exe',
];

export const DEFAULT_NEVER_RECORD_TITLE_EXECUTABLES = [
  'discord.exe',
  'slack.exe',
  'teams.exe',
  'ms-teams.exe',
  'telegram.exe',
  'whatsapp.exe',
  'signal.exe',
  'outlook.exe',
  'thunderbird.exe',
];

const SENSITIVE_KEYWORD_REGEX =
  /\b(incognito|inprivate|private browsing|password|passphrase|1password|bitwarden|keepass|online banking|bdo online|bpi online|gcash|maya|paypal|stripe dashboard|one-time password|otp|authenticator|seed phrase|recovery phrase|secret key)\b/i;

export const DEFAULT_PRIVACY_FILTER_CONFIG: PrivacyFilterConfig = {
  blockedExecutables: DEFAULT_BLOCKED_EXECUTABLES,
  neverRecordTitleExecutables: DEFAULT_NEVER_RECORD_TITLE_EXECUTABLES,
  titleRedactionPatterns: [],
  blockSensitiveKeywords: true,
};

export interface PrivacyFilterInput {
  executableName: string;
  appName: string;
  windowTitle?: string;
  workspaceName?: string;
}

export type PrivacyFilterResult =
  | { blocked: true; reason: 'blocked_app' | 'sensitive_keyword' }
  | {
      blocked: false;
      appName: string;
      executableName: string;
      windowTitle?: string;
      workspaceName?: string;
    };

export function applyPrivacyFilter(
  input: PrivacyFilterInput,
  config: PrivacyFilterConfig = DEFAULT_PRIVACY_FILTER_CONFIG,
): PrivacyFilterResult {
  const exe = input.executableName.trim().toLowerCase();

  if (config.blockedExecutables.some((b) => b.toLowerCase() === exe)) {
    return { blocked: true, reason: 'blocked_app' };
  }

  const rawTitle = input.windowTitle?.trim();
  if (config.blockSensitiveKeywords && rawTitle && SENSITIVE_KEYWORD_REGEX.test(rawTitle)) {
    return { blocked: true, reason: 'sensitive_keyword' };
  }

  // Strip title completely for messaging / email / private apps
  if (config.neverRecordTitleExecutables.some((n) => n.toLowerCase() === exe)) {
    return {
      blocked: false,
      appName: input.appName,
      executableName: input.executableName,
      windowTitle: undefined,
      workspaceName: input.workspaceName,
    };
  }

  // Apply custom regex redaction rules
  let sanitizedTitle = rawTitle;
  if (sanitizedTitle && config.titleRedactionPatterns.length > 0) {
    for (const pattern of config.titleRedactionPatterns) {
      if (!pattern.trim()) continue;
      try {
        const rx = new RegExp(pattern, 'gi');
        sanitizedTitle = sanitizedTitle.replace(rx, '[REDACTED]');
      } catch {
        // Ignore malformed user regex
      }
    }
  }

  return {
    blocked: false,
    appName: input.appName,
    executableName: input.executableName,
    windowTitle: sanitizedTitle,
    workspaceName: input.workspaceName,
  };
}
