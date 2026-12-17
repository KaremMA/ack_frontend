import { ApiResponse, UnwrappedApiResult } from '@core/models';

interface NestedMessageData<T> {
  message?: string;
  data?: T | null;
  meta?: ApiResponse<T>['meta'];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function looksLikeNestedEnvelope(value: unknown): value is NestedMessageData<unknown> {
  return isRecord(value) && 'data' in value && ('message' in value || 'meta' in value);
}

/**
 * Backend ResponseTransformInterceptor double-wraps controllers that return
 * `{ message, data }` without `meta`. Normalize to a single usable result.
 */
export function unwrapApiPayload<T>(payload: unknown): UnwrappedApiResult<T> {
  if (!isRecord(payload)) {
    return {
      success: true,
      message: '',
      data: payload as T,
      meta: null,
    };
  }

  const outer = payload as Partial<ApiResponse<unknown>>;
  let message = typeof outer.message === 'string' ? outer.message : '';
  let meta = outer.meta ?? null;
  let data: unknown = 'data' in outer ? outer.data : payload;
  const success = typeof outer.success === 'boolean' ? outer.success : true;

  if (looksLikeNestedEnvelope(data)) {
    if (typeof data.message === 'string' && data.message.length > 0) {
      message = data.message;
    }
    if (data.meta !== undefined) {
      meta = data.meta ?? null;
    }
    data = data.data ?? null;
  }

  return {
    success,
    message,
    data: (data as T | null) ?? null,
    meta,
  };
}
