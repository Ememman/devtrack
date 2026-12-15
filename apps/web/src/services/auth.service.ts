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
    });
    authStorage.setTokens(data.tokens);
    return data;
  },

  async login(input: LoginInput & { totpCode?: string }): Promise<AuthResponse> {
    const data = await apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: input,
      skipAuth: true,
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
};
