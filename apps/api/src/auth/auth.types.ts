export interface JwtPayload {
  sub: string;
  email: string;
  username: string;
  type: 'access' | 'refresh';
}

export interface AuthenticatedUser {
  userId: string;
  email: string;
  username: string;
}
