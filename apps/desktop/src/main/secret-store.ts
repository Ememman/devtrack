import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';
import { app, safeStorage } from 'electron';
import * as fs from 'fs';
import * as os from 'os';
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

function deriveMachineFallbackKey(): Buffer {
  const material = `${os.hostname()}|${os.userInfo().username}|${process.platform}|devtrack-companion-v1`;
  return scryptSync(material, 'devtrack-dpapi-fallback-salt-v1', 32);
}

function encryptFallbackAesGcm(plain: string): string {
  const key = deriveMachineFallbackKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `aes:${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

function decryptFallbackAesGcm(payload: string): string {
  const parts = payload.split(':');
  if (parts.length !== 4 || parts[0] !== 'aes') return '';
  try {
    const key = deriveMachineFallbackKey();
    const iv = Buffer.from(parts[1], 'base64');
    const tag = Buffer.from(parts[2], 'base64');
    const data = Buffer.from(parts[3], 'base64');
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}

function encryptString(plain: string): { enc?: string; plain?: string } {
  if (!plain) return {};
  if (safeStorage.isEncryptionAvailable()) {
    return { enc: `dpapi:${safeStorage.encryptString(plain).toString('base64')}` };
  }
  // Never persist secrets in plaintext even when OS DPAPI/keyring is unavailable
  return { enc: encryptFallbackAesGcm(plain) };
}

function decryptString(enc?: string, plain?: string): string {
  if (enc) {
    if (enc.startsWith('aes:')) {
      return decryptFallbackAesGcm(enc);
    }
    const dpapiPayload = enc.startsWith('dpapi:') ? enc.slice(6) : enc;
    if (safeStorage.isEncryptionAvailable()) {
      try {
        return safeStorage.decryptString(Buffer.from(dpapiPayload, 'base64'));
      } catch {
        return '';
      }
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
