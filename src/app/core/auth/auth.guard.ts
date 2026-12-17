import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserSessionService } from '@core/services/user-session.service';
import { TokenService } from '@core/services/token.service';

function hasAdminSession(): boolean {
  const session = inject(UserSessionService);
  const tokens = inject(TokenService);
  const user = session.user();
  return (
    !!user &&
    user.role === 'ADMIN' &&
    tokens.hasAccessToken() &&
    (session.isAuthenticated() || !tokens.isAccessTokenExpired())
  );
}

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  return hasAdminSession() ? true : router.createUrlTree(['/auth/login']);
};

export const adminGuard: CanActivateFn = authGuard;

export const guestGuard: CanActivateFn = () => {
  const router = inject(Router);
  return hasAdminSession() ? router.createUrlTree(['/']) : true;
};
