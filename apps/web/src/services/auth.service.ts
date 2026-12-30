import type {
  ActiveSessionRecord,
  AuthResponse,
  TotpEnableResponse,
  TotpSetupResponse,
  UserProfile,
} from '@devtrack/shared-types';
import type { LoginInput, RegisterInput } from '@devtrack/validation';
import { apiRequest } from '@/lib/api-client';
import { authStorage } from '@/store/auth-storage';

export const authService = {
  async register(input: RegisterInput): Promise<AuthResponse> {
    const { confirmPassword: _confirmPassword, ...payload } = input;
    const data = await apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: payload,
      skipAuth: true,
      waitForWake: true,
    });
    authStorage.setTokens(data.tokens);
    return data;
  },

  async login(input: LoginInput & { totpCode?: string }): Promise<AuthResponse> {
    const data = await apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: input,
      skipAuth: true,
      waitForWake: true,
    });
    authStorage.setTokens(data.tokens);
    return data;
  },

  async logout(): Promise<void> {
    try {
      await apiRequest<{ loggedOut: boolean }>('/auth/logout', {
        method: 'POST',
        body: {},
      });
    } finally {
      authStorage.clear();
    }
  },

  async getMe(): Promise<UserProfile> {
    return apiRequest<UserProfile>('/auth/me', { method: 'GET' });
  },

  listSessions(): Promise<ActiveSessionRecord[]> {
    return apiRequest<ActiveSessionRecord[]>('/auth/sessions', { method: 'GET' });
  },

  revokeSession(id: string): Promise<{ revoked: true }> {
    return apiRequest<{ revoked: true }>(`/auth/sessions/${id}`, { method: 'DELETE' });
  },

  revokeOtherSessions(): Promise<{ revokedCount: number }> {
    return apiRequest<{ revokedCount: number }>('/auth/sessions/revoke-others', {
      method: 'POST',
      body: {},
    });
  },

  setupTotp(): Promise<TotpSetupResponse> {
    return apiRequest<TotpSetupResponse>('/auth/2fa/setup', { method: 'POST', body: {} });
  },

  enableTotp(code: string): Promise<TotpEnableResponse> {
    return apiRequest<TotpEnableResponse>('/auth/2fa/enable', {
      method: 'POST',
      body: { code },
    });
  },

  disableTotp(code: string): Promise<{ enabled: false }> {
    return apiRequest<{ enabled: false }>('/auth/2fa/disable', {
      method: 'POST',
      body: { code },
    });
  },

  listPasskeys(): Promise<
    Array<{
      id: string;
      credentialId: string;
      name: string;
      algorithm: number;
      transports: string[];
      lastUsedAt: string | null;
      createdAt: string;
    }>
  > {
    return apiRequest('/auth/passkeys', { method: 'GET' });
  },

  async registerPasskey(name: string): Promise<{ id: string; name: string }> {
    if (typeof window === 'undefined' || !window.PublicKeyCredential || !navigator.credentials) {
      throw new Error('Passkeys (WebAuthn) are not supported by this browser.');
    }

    const toBytes = (b64url: string): ArrayBuffer => {
      const padded = b64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64url.length + 3) % 4);
      const bin = atob(padded);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return arr.buffer;
    };
    const toB64Url = (buf: ArrayBuffer): string => {
      const bytes = new Uint8Array(buf);
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    };

    const opts = await apiRequest<{
      challenge: string;
      rp: { name: string; id: string };
      user: { id: string; name: string; displayName: string };
      pubKeyCredParams: Array<{ type: 'public-key'; alg: number }>;
      timeout: number;
      excludeCredentials: Array<{ id: string; type: 'public-key' }>;
    }>('/auth/passkeys/register/options', { method: 'POST', body: {} });

    const cred = (await navigator.credentials.create({
      publicKey: {
        challenge: toBytes(opts.challenge),
        rp: opts.rp,
        user: {
          id: toBytes(opts.user.id),
          name: opts.user.name,
          displayName: opts.user.displayName,
        },
        pubKeyCredParams: opts.pubKeyCredParams,
        timeout: opts.timeout,
        attestation: 'none',
        excludeCredentials: opts.excludeCredentials.map((c) => ({
          id: toBytes(c.id),
          type: 'public-key',
        })),
      },
    })) as PublicKeyCredential | null;

    if (!cred) throw new Error('Passkey registration was cancelled.');
    const response = cred.response as AuthenticatorAttestationResponse;
    const spki = response.getPublicKey?.();
    if (!spki) {
      throw new Error('Browser did not return a standard SPKI public key.');
    }

    return apiRequest('/auth/passkeys/register/verify', {
      method: 'POST',
      body: {
        challenge: opts.challenge,
        credentialId: toB64Url(cred.rawId),
        clientDataJSON: toB64Url(response.clientDataJSON),
        publicKeySpki: toB64Url(spki),
        algorithm: response.getPublicKeyAlgorithm?.() ?? -7,
        name,
        transports: response.getTransports?.() ?? [],
      },
    });
  },

  removePasskey(
    id: string,
    proof?: { currentPassword?: string; totpCode?: string },
  ): Promise<{ deleted: true }> {
    const headers: Record<string, string> = {};
    if (proof?.currentPassword) headers['X-Step-Up-Password'] = proof.currentPassword;
    if (proof?.totpCode) headers['X-Step-Up-Totp'] = proof.totpCode;
    return apiRequest<{ deleted: true }>(`/auth/passkeys/${id}`, {
      method: 'DELETE',
      headers: Object.keys(headers).length > 0 ? headers : undefined,
    });
  },
};
