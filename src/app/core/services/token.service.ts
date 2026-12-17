import { Injectable, inject, signal } from '@angular/core';
import { JwtHelperService } from '@auth0/angular-jwt';
import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class TokenService {
  private readonly accessKey = 'access_token';
  private readonly refreshKey = 'refresh_token';
  private readonly storage = inject(StorageService);
  private readonly jwt = new JwtHelperService();

  private readonly accessTokenSignal = signal<string | null>(this.storage.getRaw(this.accessKey));
  private readonly refreshTokenSignal = signal<string | null>(this.storage.getRaw(this.refreshKey));

  readonly accessToken = this.accessTokenSignal.asReadonly();
  readonly refreshToken = this.refreshTokenSignal.asReadonly();

  getAccessToken(): string | null {
    return this.accessTokenSignal();
  }

  getRefreshToken(): string | null {
    return this.refreshTokenSignal();
  }

  setTokens(accessToken: string, refreshToken: string): void {
    this.storage.setRaw(this.accessKey, accessToken);
    this.storage.setRaw(this.refreshKey, refreshToken);
    this.accessTokenSignal.set(accessToken);
    this.refreshTokenSignal.set(refreshToken);
  }

  clear(): void {
    this.storage.remove(this.accessKey);
    this.storage.remove(this.refreshKey);
    this.accessTokenSignal.set(null);
    this.refreshTokenSignal.set(null);
  }

  hasAccessToken(): boolean {
    return !!this.accessTokenSignal();
  }

  isAccessTokenExpired(offsetSeconds = 30): boolean {
    const token = this.accessTokenSignal();
    if (!token) {
      return true;
    }
    try {
      return this.jwt.isTokenExpired(token, offsetSeconds);
    } catch {
      return true;
    }
  }
}
