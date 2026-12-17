import { HttpParams } from '@angular/common/http';
import { PaginationQuery } from '@core/models';

export function joinApiUrl(baseUrl: string, path: string): string {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const normalizedPath = path.replace(/^\/+/, '');
  return `${normalizedBase}/${normalizedPath}`;
}

export function toHttpParams(
  query?: Record<string, string | number | boolean | null | undefined> | PaginationQuery,
): HttpParams {
  let params = new HttpParams();
  if (!query) {
    return params;
  }

  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return;
    }
    params = params.set(key, String(value));
  });

  return params;
}
