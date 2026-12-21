import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, switchMap, throwError } from 'rxjs';
import { SKIP_AUTH } from '@core/api/http-context.tokens';
import { AuthService } from '@core/auth/auth.service';
import { TokenService } from '@core/services/token.service';
import { UserSessionService } from '@core/services/user-session.service';

const PUBLIC_AUTH_PATHS = [
  '/auth/login',
  '/auth/refresh',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
];

let refreshInFlight: ReturnType<AuthService['refresh']> | null = null;

function isPublicAuthUrl(url: string): boolean {
  return PUBLIC_AUTH_PATHS.some((path) => url.includes(path));
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const tokens = inject(TokenService);
  const auth = inject(AuthService);
  const session = inject(UserSessionService);
  const router = inject(Router);

  const skipAuth = req.context.get(SKIP_AUTH) || isPublicAuthUrl(req.url);
  const accessToken = tokens.getAccessToken();

  const authReq =
    !skipAuth && accessToken
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${accessToken}`,
          },
        })
      : req;

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401 || skipAuth) {
        return throwError(() => error);
      }

      const refreshToken = tokens.getRefreshToken();
      if (!refreshToken) {
        session.clearSession();
        void router.navigateByUrl('/auth/login');
        return throwError(() => error);
      }

      if (!refreshInFlight) {
        refreshInFlight = auth.refresh(refreshToken).pipe(
          finalize(() => {
            refreshInFlight = null;
          }),
        );
      }

      return refreshInFlight.pipe(
        catchError((refreshError: unknown) => {
          session.clearSession();
          void router.navigateByUrl('/auth/login');
          return throwError(() => refreshError);
        }),
        switchMap((payload) => {
          const retryReq = req.clone({
            setHeaders: {
              Authorization: `Bearer ${payload.accessToken}`,
            },
          });
          return next(retryReq).pipe(
            catchError((retryError: unknown) => {
              if (retryError instanceof HttpErrorResponse && retryError.status === 401) {
                session.clearSession();
                void router.navigateByUrl('/auth/login');
              }
              return throwError(() => retryError);
            }),
          );
        }),
      );
    }),
  );
};
