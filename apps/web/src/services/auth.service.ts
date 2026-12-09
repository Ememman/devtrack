import type { AuthResponse, UserProfile } from '@devtrack/shared-types';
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

  async login(input: LoginInput): Promise<AuthResponse> {
    const data = await apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: input,
      skipAuth: true,
    });
    authStorage.setTokens(data.tokens);
    return data;
  },

  async logout(): Promise<void> {
    const refreshToken = authStorage.getRefreshToken();
    try {
      await apiRequest<{ loggedOut: boolean }>('/auth/logout', {
        method: 'POST',
        body: refreshToken ? { refreshToken } : {},
      });
    } finally {
      authStorage.clear();
    }
  },

  async getMe(): Promise<UserProfile> {
    return apiRequest<UserProfile>('/auth/me', { method: 'GET' });
  },
};
