import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, computed, inject, signal } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { ErrorHandlingService } from '@core/services/error-handling.service';
import { NotificationService } from '@core/services/notification.service';
import { scheduleShakeInvalidFormFields } from '@shared/utils/field-shake';

@Component({
  selector: 'app-login-page',
  standalone: false,
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly errors = inject(ErrorHandlingService);
  private readonly host = inject(ElementRef<HTMLElement>);

  protected readonly submitting = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly showPassword = signal(false);
  protected readonly passwordInputType = computed(() =>
    this.showPassword() ? 'text' : 'password',
  );

  protected readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.minLength(3)]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  protected togglePassword(): void {
    this.showPassword.update((value) => !value);
  }

  protected submit(): void {
    this.formError.set(null);

    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      scheduleShakeInvalidFormFields(this.host.nativeElement.querySelector('form'));
      return;
    }

    this.submitting.set(true);
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        this.notifications.success('تم تسجيل الدخول بنجاح');
        void this.router.navigateByUrl('/');
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        this.formError.set(this.resolveErrorMessage(err));
      },
      complete: () => this.submitting.set(false),
    });
  }

  private resolveErrorMessage(err: unknown): string {
    if (err instanceof Error && err.message.includes('الإدارية')) {
      return err.message;
    }

    if (err instanceof HttpErrorResponse) {
      return this.errors.fromHttpError(err).userMessage;
    }

    return 'تعذر تسجيل الدخول. حاول مرة أخرى.';
  }
}
