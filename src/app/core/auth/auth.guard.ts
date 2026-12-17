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

/** Requires an authenticated ADMIN session. */
export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  return hasAdminSession() ? true : router.createUrlTree(['/auth/login']);
};

/** Alias for admin-only route protection. */
export const adminGuard: CanActivateFn = authGuard;

/** Blocks auth pages when an admin session already exists. */
export const guestGuard: CanActivateFn = () => {
  const router = inject(Router);
  return hasAdminSession() ? router.createUrlTree(['/']) : true;
};
