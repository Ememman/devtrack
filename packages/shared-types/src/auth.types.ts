export interface UserProfile {
  id: string;
  email: string;
  name: string;
  username: string;
  avatarUrl?: string;
  timezone: string;
  githubConnected: boolean;
  emailVerified?: boolean;
  totpEnabled?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

export interface AuthResponse {
  user: UserProfile;
  tokens: AuthTokens;
}

export interface ActiveSessionRecord {
  id: string;
  deviceType: 'web' | 'desktop' | 'extension';
  userAgent: string;
  ipAddress: string;
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string;
  isCurrent: boolean;
}

export interface TotpSetupResponse {
  secret: string;
  otpauthUrl: string;
}

export interface TotpEnableResponse {
  enabled: true;
  recoveryCodes: string[];
}
