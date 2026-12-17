const SENSITIVE_KEY_RX =
  /(password|passwd|secret|token|authorization|cookie|apikey|api_key|windowtitle|totp|recovery)/i;

const SECRET_VALUE_PATTERNS: RegExp[] = [
  /eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}/g, // JWT
  /\bdt_(?:pat|dev|br)_[a-f0-9]{8,}\b/gi, // DevTrack tokens
  /\bgh[pousr]_[A-Za-z0-9_]{20,}\b/g, // GitHub tokens
  /mongodb(?:\+srv)?:\/\/[^@\s]+@/gi, // MongoDB credentials in URI
];

export function scrubSensitiveString(input: string): string {
  let out = input;
  for (const rx of SECRET_VALUE_PATTERNS) {
    out = out.replace(rx, '[REDACTED]');
  }
  return out;
}

export function scrubSensitiveObject<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') return scrubSensitiveString(value) as unknown as T;
  if (typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => scrubSensitiveObject(item)) as unknown as T;
  }
  const input = value as Record<string, unknown>;
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (SENSITIVE_KEY_RX.test(k)) {
      cleaned[k] = '[REDACTED]';
    } else {
      cleaned[k] = scrubSensitiveObject(v);
    }
  }
  return cleaned as T;
}
