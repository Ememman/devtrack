import {
  DEVTRACK_BRIDGE_BASE_URL,
  DEVTRACK_BRIDGE_SECRET_HEADER,
  type BridgeFocusTimerPayload,
  type BridgeHealthResponse,
} from '@devtrack/shared-types';

const BRIDGE_SECRET_STORAGE_KEY = 'devtrack_local_bridge_secret';

export type BridgePairingStatus =
  | 'unpaired'
  | 'paired'
  | 'invalid_secret'
  | 'blocked_or_offline';

export function getSavedBridgeSecret(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(BRIDGE_SECRET_STORAGE_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function saveBridgeSecret(secret: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = secret.trim();
    if (!clean) {
      window.localStorage.removeItem(BRIDGE_SECRET_STORAGE_KEY);
    } else {
      window.localStorage.setItem(BRIDGE_SECRET_STORAGE_KEY, clean);
    }
  } catch {
    // Ignore storage quota / private-mode restrictions
  }
}

export async function verifyLocalBridgePairing(
  secretOverride?: string,
): Promise<{ status: BridgePairingStatus; health?: BridgeHealthResponse }> {
  const secret = (secretOverride ?? getSavedBridgeSecret()).trim();
  if (!secret) {
    return { status: 'unpaired' };
  }

  try {
    const res = await fetch(`${DEVTRACK_BRIDGE_BASE_URL}/bridge-health`, {
      method: 'GET',
      mode: 'cors',
      headers: {
        [DEVTRACK_BRIDGE_SECRET_HEADER]: secret,
      },
    });
    if (res.ok) {
      const health = (await res.json()) as BridgeHealthResponse;
      return { status: 'paired', health };
    }
    if (res.status === 401 || res.status === 403) {
      return { status: 'invalid_secret' };
    }
    return { status: 'blocked_or_offline' };
  } catch {
    // Gracefully degrade when Electron is offline or browser blocks Private Network Access
    return { status: 'blocked_or_offline' };
  }
}

export async function pushFocusTimerToBridge(
  payload: BridgeFocusTimerPayload,
): Promise<boolean> {
  const secret = getSavedBridgeSecret();
  if (!secret) return false;

  try {
    const res = await fetch(`${DEVTRACK_BRIDGE_BASE_URL}/focus-timer`, {
      method: 'POST',
      mode: 'cors',
      headers: {
        'Content-Type': 'application/json',
        [DEVTRACK_BRIDGE_SECRET_HEADER]: secret,
      },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    // Gracefully degrade when companion is offline or browser blocks localhost PNA
    return false;
  }
}
