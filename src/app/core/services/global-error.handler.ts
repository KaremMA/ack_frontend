import { ErrorHandler, Injectable, inject } from '@angular/core';
import { ErrorHandlingService } from './error-handling.service';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly errors = inject(ErrorHandlingService);

  handleError(error: unknown): void {
    const appError = this.errors.fromRuntimeError(error);
    this.errors.notify(appError);
  }
}
