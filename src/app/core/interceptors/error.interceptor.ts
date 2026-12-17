import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { SKIP_ERROR_TOAST } from '@core/api/http-context.tokens';
import { ErrorHandlingService } from '@core/services/error-handling.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const errors = inject(ErrorHandlingService);
  const skipToast = req.context.get(SKIP_ERROR_TOAST);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        const appError = errors.fromHttpError(error);
        // 401 handled by auth interceptor for session refresh/redirect.
        const silent = skipToast || error.status === 401;
        errors.notify(appError, { silent });
      }
      return throwError(() => error);
    }),
  );
};
