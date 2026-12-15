export const DEVTRACK_BRIDGE_PORT = 47891;
export const DEVTRACK_BRIDGE_HOST = '127.0.0.1';
export const DEVTRACK_BRIDGE_BASE_URL = `http://${DEVTRACK_BRIDGE_HOST}:${DEVTRACK_BRIDGE_PORT}`;
export const DEVTRACK_BRIDGE_SECRET_HEADER = 'X-DevTrack-Bridge-Secret';

export interface BridgeBrowserEventPayload {
  domain: string;
  browserName?: string;
}

export interface BridgeFocusTimerPayload {
  active: boolean;
  title?: string;
  remainingSeconds?: number;
  targetMinutes?: number;
  running?: boolean;
}

export interface BridgeHealthResponse {
  ok: true;
  service: 'devtrack-desktop-bridge';
  version: string;
  paired: true;
}
