export type UserRole = 'ADMIN' | 'CUSTOMER';

export interface AuthUser {
  id: number;
  username: string;
  role: UserRole;
}

export interface AuthTokensPayload {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface LogoutRequest {
  refreshToken: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface ForgotPasswordRequest {
  username: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface ForgotPasswordResult {
  message: string;
  resetToken?: string;
}

export interface CurrentUser {
  id: number;
  username: string;
  role: UserRole;
  groupId: number | null;
  isActive: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
