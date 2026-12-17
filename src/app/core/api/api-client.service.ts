import { HttpClient, HttpContext, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { PaginationQuery, UnwrappedApiResult } from '@core/models';
import { AppConfigService } from '@core/services/app-config.service';
import { unwrapApiPayload } from './api-response.util';
import { joinApiUrl, toHttpParams } from './api-url.util';
import { SKIP_AUTH, SKIP_ERROR_TOAST, SKIP_LOADING } from './http-context.tokens';

export interface ApiRequestOptions {
  query?: Record<string, string | number | boolean | null | undefined> | PaginationQuery;
  headers?: HttpHeaders | Record<string, string | string[]>;
  context?: HttpContext;
  skipAuth?: boolean;
  skipLoading?: boolean;
  skipErrorToast?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ApiClientService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(AppConfigService);

  get<T>(path: string, options?: ApiRequestOptions): Observable<UnwrappedApiResult<T>> {
    return this.http
      .get<unknown>(this.url(path), this.buildOptions(options))
      .pipe(map((payload) => unwrapApiPayload<T>(payload)));
  }

  post<T>(
    path: string,
    body: unknown = null,
    options?: ApiRequestOptions,
  ): Observable<UnwrappedApiResult<T>> {
    return this.http
      .post<unknown>(this.url(path), body, this.buildOptions(options))
      .pipe(map((payload) => unwrapApiPayload<T>(payload)));
  }

  put<T>(
    path: string,
    body: unknown = null,
    options?: ApiRequestOptions,
  ): Observable<UnwrappedApiResult<T>> {
    return this.http
      .put<unknown>(this.url(path), body, this.buildOptions(options))
      .pipe(map((payload) => unwrapApiPayload<T>(payload)));
  }

  patch<T>(
    path: string,
    body: unknown = null,
    options?: ApiRequestOptions,
  ): Observable<UnwrappedApiResult<T>> {
    return this.http
      .patch<unknown>(this.url(path), body, this.buildOptions(options))
      .pipe(map((payload) => unwrapApiPayload<T>(payload)));
  }

  delete<T>(path: string, options?: ApiRequestOptions): Observable<UnwrappedApiResult<T>> {
    return this.http
      .delete<unknown>(this.url(path), this.buildOptions(options))
      .pipe(map((payload) => unwrapApiPayload<T>(payload)));
  }

  private url(path: string): string {
    return joinApiUrl(this.config.apiBaseUrl, path);
  }

  private buildOptions(options?: ApiRequestOptions) {
    let context = options?.context ?? new HttpContext();
    if (options?.skipAuth) {
      context = context.set(SKIP_AUTH, true);
    }
    if (options?.skipLoading) {
      context = context.set(SKIP_LOADING, true);
    }
    if (options?.skipErrorToast) {
      context = context.set(SKIP_ERROR_TOAST, true);
    }

    return {
      params: toHttpParams(options?.query),
      headers: options?.headers,
      context,
    };
  }
}
