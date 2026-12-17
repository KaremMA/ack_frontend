import { Injectable, inject } from '@angular/core';
import { Observable, map, of, tap, throwError } from 'rxjs';
import { ApiClientService } from '@core/api/api-client.service';
import {
  AuthTokensPayload,
  ChangePasswordRequest,
  CurrentUser,
  ForgotPasswordRequest,
  ForgotPasswordResult,
  LoginRequest,
  ResetPasswordRequest,
} from '@core/models';
import { UserSessionService } from '@core/services/user-session.service';
import { TokenService } from '@core/services/token.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiClientService);
  private readonly session = inject(UserSessionService);
  private readonly tokens = inject(TokenService);

  login(payload: LoginRequest): Observable<AuthTokensPayload> {
    return this.api
      .post<AuthTokensPayload>('auth/login', payload, {
        skipAuth: true,
        skipErrorToast: true,
      })
      .pipe(
        map((result) => this.requireAdminAuthPayload(result.data)),
        tap((auth) => this.persistAuth(auth)),
      );
  }

  refresh(refreshToken?: string): Observable<AuthTokensPayload> {
    const token = refreshToken ?? this.tokens.getRefreshToken();
    if (!token) {
      return throwError(() => new Error('Refresh token is missing'));
    }

    return this.api
      .post<AuthTokensPayload>(
        'auth/refresh',
        { refreshToken: token },
        { skipAuth: true, skipLoading: true, skipErrorToast: true },
      )
      .pipe(
        map((result) => this.requireAdminAuthPayload(result.data)),
        tap((auth) => this.persistAuth(auth)),
      );
  }

  logout(): Observable<null> {
    const refreshToken = this.tokens.getRefreshToken();
    if (!refreshToken) {
      this.session.clearSession();
      return of(null);
    }

    return this.api
      .post<null>('auth/logout', { refreshToken }, { skipAuth: true, skipErrorToast: true })
      .pipe(
        map(() => null),
        tap(() => this.session.clearSession()),
      );
  }

  logoutAll(): Observable<null> {
    return this.api.post<null>('auth/logout-all').pipe(
      map(() => null),
      tap(() => this.session.clearSession()),
    );
  }

  changePassword(payload: ChangePasswordRequest): Observable<null> {
    return this.api.post<null>('auth/change-password', payload).pipe(map(() => null));
  }

  forgotPassword(payload: ForgotPasswordRequest): Observable<ForgotPasswordResult> {
    return this.api
      .post<ForgotPasswordResult>('auth/forgot-password', payload, { skipAuth: true })
      .pipe(map((result) => result.data ?? { message: result.message }));
  }

  resetPassword(payload: ResetPasswordRequest): Observable<null> {
    return this.api
      .post<null>('auth/reset-password', payload, { skipAuth: true })
      .pipe(map(() => null));
  }

  me(): Observable<CurrentUser> {
    return this.api.get<CurrentUser>('users/me').pipe(
      map((result) => {
        if (!result.data) {
          throw new Error('Current user payload is empty');
        }
        if (result.data.role !== 'ADMIN') {
          this.session.clearSession();
          throw new Error('Admin access required');
        }
        return result.data;
      }),
      tap((user) =>
        this.session.setUser({
          id: user.id,
          username: user.username,
          role: user.role,
        }),
      ),
    );
  }

  private persistAuth(auth: AuthTokensPayload): void {
    this.session.applyAuthSession(auth.user, auth.accessToken, auth.refreshToken);
  }

  private requireAdminAuthPayload(data: AuthTokensPayload | null): AuthTokensPayload {
    if (!data?.accessToken || !data.refreshToken || !data.user) {
      throw new Error('Invalid authentication payload from API');
    }
    if (data.user.role !== 'ADMIN') {
      this.session.clearSession();
      throw new Error('هذه البوابة مخصصة للحسابات الإدارية فقط');
    }
    return data;
  }
}
