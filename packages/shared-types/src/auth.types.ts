export interface UserProfile {
  id: string;
  email: string;
  name: string;
  username: string;
  avatarUrl?: string;
  timezone: string;
  githubConnected: boolean;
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
