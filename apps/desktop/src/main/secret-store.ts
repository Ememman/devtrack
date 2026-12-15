import { randomBytes } from 'crypto';
import { app, safeStorage } from 'electron';
import * as fs from 'fs';
import * as path from 'path';

export interface StoredCompanionConfig {
  apiUrl: string;
  deviceToken: string;
  bridgeSecret: string;
  allowedWebOrigins: string[];
  allowedExtensionIds: string[];
}

interface PersistedConfigFile {
  apiUrl: string;
  deviceTokenEnc?: string;
  deviceTokenPlain?: string;
  bridgeSecretEnc?: string;
  bridgeSecretPlain?: string;
  allowedWebOrigins?: string[];
  allowedExtensionIds?: string[];
}

const DEFAULT_WEB_ORIGINS = [
  'https://devtrack-dun-gamma.vercel.app',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];

function getConfigPath(): string {
  return path.join(app.getPath('userData'), 'devtrack-companion.json');
}

function encryptString(plain: string): { enc?: string; plain?: string } {
  if (!plain) return {};
  if (safeStorage.isEncryptionAvailable()) {
    return { enc: safeStorage.encryptString(plain).toString('base64') };
  }
  return { plain };
}

function decryptString(enc?: string, plain?: string): string {
  if (enc && safeStorage.isEncryptionAvailable()) {
    try {
      return safeStorage.decryptString(Buffer.from(enc, 'base64'));
    } catch {
      return '';
    }
  }
  return plain ?? '';
}

export function generateBridgeSecret(): string {
  return `dt_br_${randomBytes(24).toString('hex')}`;
}

export function loadCompanionConfig(): StoredCompanionConfig {
  const filePath = getConfigPath();
  let parsed: PersistedConfigFile | null = null;

  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    parsed = JSON.parse(raw) as PersistedConfigFile;
  } catch {
    parsed = null;
  }

  // Support migrating legacy plaintext config seamlessly into DPAPI/safeStorage
  const legacyDeviceToken =
    (parsed as unknown as { deviceToken?: string } | null)?.deviceToken ?? '';

  const deviceToken =
    decryptString(parsed?.deviceTokenEnc, parsed?.deviceTokenPlain) ||
    legacyDeviceToken ||
    process.env.DEVTRACK_DEVICE_TOKEN ||
    '';

  let bridgeSecret = decryptString(parsed?.bridgeSecretEnc, parsed?.bridgeSecretPlain);
  const needsWrite = !parsed || !bridgeSecret || Boolean(legacyDeviceToken);

  if (!bridgeSecret) {
    bridgeSecret = generateBridgeSecret();
  }

  const config: StoredCompanionConfig = {
    apiUrl:
      parsed?.apiUrl ||
      process.env.DEVTRACK_API_URL ||
      'https://devtrack-vqsz.onrender.com/api/v1',
    deviceToken,
    bridgeSecret,
    allowedWebOrigins:
      Array.isArray(parsed?.allowedWebOrigins) && parsed.allowedWebOrigins.length > 0
        ? parsed.allowedWebOrigins
        : DEFAULT_WEB_ORIGINS,
    allowedExtensionIds: Array.isArray(parsed?.allowedExtensionIds)
      ? parsed.allowedExtensionIds
      : [],
  };

  if (needsWrite) {
    saveCompanionConfig(config);
  }

  return config;
}

export function saveCompanionConfig(cfg: StoredCompanionConfig): void {
  const filePath = getConfigPath();
  const deviceSec = encryptString(cfg.deviceToken);
  const bridgeSec = encryptString(cfg.bridgeSecret);

  const filePayload: PersistedConfigFile = {
    apiUrl: cfg.apiUrl,
    deviceTokenEnc: deviceSec.enc,
    deviceTokenPlain: deviceSec.plain,
    bridgeSecretEnc: bridgeSec.enc,
    bridgeSecretPlain: bridgeSec.plain,
    allowedWebOrigins: cfg.allowedWebOrigins,
    allowedExtensionIds: cfg.allowedExtensionIds,
  };

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(filePayload, null, 2), 'utf8');
}
