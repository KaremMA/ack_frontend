import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { AppError, ApiErrorBody } from '@core/models';
import { environment } from '@env/environment';
import { NotificationService } from './notification.service';

@Injectable({ providedIn: 'root' })
export class ErrorHandlingService {
  private readonly notifications = inject(NotificationService);

  fromHttpError(error: HttpErrorResponse): AppError {
    const body = this.readBody(error);
    const details = this.normalizeMessage(body?.message ?? error.message);
    const statusCode = error.status || 0;
    const userMessage = this.userMessageForStatus(statusCode, details);

    return {
      kind: 'http',
      statusCode,
      code: this.codeForStatus(statusCode),
      message: details[0] ?? error.message,
      userMessage,
      details: details.length > 1 ? details : null,
      path: body?.path ?? error.url ?? null,
      timestamp: body?.timestamp ?? new Date().toISOString(),
      original: error,
    };
  }

  fromRuntimeError(error: unknown): AppError {
    const message =
      error instanceof Error ? error.message : 'Unexpected application error';

    return {
      kind: 'runtime',
      statusCode: null,
      code: 'RUNTIME_ERROR',
      message,
      userMessage: 'حدث خطأ غير متوقع. يرجى المحاولة لاحقاً.',
      details: null,
      path: null,
      timestamp: new Date().toISOString(),
      original: error,
    };
  }

  notify(appError: AppError, options?: { silent?: boolean }): void {
    if (!environment.production) {
      console.error('[AppError]', appError);
    }

    if (options?.silent) {
      return;
    }

    this.notifications.error('خطأ', appError.userMessage);
  }

  private readBody(error: HttpErrorResponse): ApiErrorBody | null {
    if (!error.error || typeof error.error !== 'object') {
      return null;
    }
    return error.error as ApiErrorBody;
  }

  private normalizeMessage(message: string | string[] | undefined): string[] {
    if (!message) {
      return [];
    }
    return Array.isArray(message) ? message : [message];
  }

  private codeForStatus(status: number): string {
    switch (status) {
      case 0:
        return 'NETWORK_ERROR';
      case 400:
        return 'BAD_REQUEST';
      case 401:
        return 'UNAUTHORIZED';
      case 403:
        return 'FORBIDDEN';
      case 404:
        return 'NOT_FOUND';
      case 409:
        return 'CONFLICT';
      case 422:
        return 'UNPROCESSABLE_ENTITY';
      case 429:
        return 'TOO_MANY_REQUESTS';
      default:
        return status >= 500 ? 'SERVER_ERROR' : 'HTTP_ERROR';
    }
  }

  private userMessageForStatus(status: number, details: string[]): string {
    const firstDetail = details[0];

    switch (status) {
      case 0:
        return 'تعذر الاتصال بالخادم. تحقق من الاتصال بالشبكة.';
      case 400:
        return firstDetail ?? 'الطلب غير صالح.';
      case 401:
        return firstDetail ?? 'انتهت صلاحية الجلسة أو المصادقة مطلوبة.';
      case 403:
        return firstDetail ?? 'ليست لديك صلاحية لتنفيذ هذا الإجراء.';
      case 404:
        return firstDetail ?? 'المورد المطلوب غير موجود.';
      case 409:
        return firstDetail ?? 'يوجد تعارض مع البيانات الحالية.';
      case 422:
        return firstDetail ?? 'تعذر معالجة البيانات المرسلة.';
      case 429:
        return 'تم تجاوز عدد المحاولات المسموح. حاول لاحقاً.';
      default:
        if (status >= 500) {
          return 'حدث خطأ في الخادم. حاول مرة أخرى لاحقاً.';
        }
        return firstDetail ?? 'حدث خطأ أثناء معالجة الطلب.';
    }
  }
}
