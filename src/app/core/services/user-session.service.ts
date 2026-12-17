import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthUser, UserRole } from '@core/models';
import { StorageService } from './storage.service';
import { TokenService } from './token.service';

@Injectable({ providedIn: 'root' })
export class UserSessionService {
  private readonly userKey = 'auth_user';
  private readonly storage = inject(StorageService);
  private readonly tokens = inject(TokenService);

  private readonly userSignal = signal<AuthUser | null>(this.storage.get<AuthUser>(this.userKey));

  readonly user = this.userSignal.asReadonly();
  readonly isAuthenticated = computed(
    () => !!this.userSignal() && this.tokens.hasAccessToken() && !this.tokens.isAccessTokenExpired(),
  );
  readonly role = computed<UserRole | null>(() => this.userSignal()?.role ?? null);

  setUser(user: AuthUser): void {
    this.storage.set(this.userKey, user);
    this.userSignal.set(user);
  }

  clear(): void {
    this.storage.remove(this.userKey);
    this.userSignal.set(null);
  }

  applyAuthSession(user: AuthUser, accessToken: string, refreshToken: string): void {
    this.tokens.setTokens(accessToken, refreshToken);
    this.setUser(user);
  }

  clearSession(): void {
    this.tokens.clear();
    this.clear();
  }
}
