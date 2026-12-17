import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { SKIP_LOADING } from '@core/api/http-context.tokens';
import { GlobalLoadingService } from '@core/services/global-loading.service';

export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.context.get(SKIP_LOADING)) {
    return next(req);
  }

  const loading = inject(GlobalLoadingService);
  loading.show();

  return next(req).pipe(finalize(() => loading.hide()));
};
