import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  Output,
  inject,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { NotificationService } from '@core/services/notification.service';
import {
  CreateSystemUserPayload,
  PermissionGroupSummary,
  SystemUser,
  UpdateSystemUserPayload,
} from '../../../../core/models/users.models';
import { UsersApiService } from '../../../../core/services/users.service';

const USERNAME_RE = /^[a-zA-Z0-9._-]+$/;
const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/;

@Component({
  selector: 'app-upsert-user',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './upsert-user.component.html',
  styleUrl: './upsert-user.component.scss',
})
export class UpsertUserComponent implements OnChanges {
  private readonly usersApi = inject(UsersApiService);
  private readonly notify = inject(NotificationService);
  private readonly cdr = inject(ChangeDetectorRef);

  @Input() user: SystemUser | null = null;
  @Input() groups: PermissionGroupSummary[] = [];
  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly saved = new EventEmitter<SystemUser>();

  protected saving = false;
  protected formError = '';
  protected form = {
    username: '',
    firstName: '',
    lastName: '',
    password: '',
    groupId: null as number | null,
    isActive: true,
  };

  protected get isEditMode(): boolean {
    return this.user !== null;
  }

  ngOnChanges(): void {
    this.formError = '';
    if (this.user) {
      this.form = {
        username: this.user.username,
        firstName: this.user.firstName ?? '',
        lastName: this.user.lastName ?? '',
        password: '',
        groupId: this.user.groupId,
        isActive: this.user.isActive,
      };
    } else {
      this.form = {
        username: '',
        firstName: '',
        lastName: '',
        password: '',
        groupId: this.groups[0]?.id ?? null,
        isActive: true,
      };
    }
  }

  protected submit(): void {
    this.formError = '';
    const username = this.form.username.trim();
    const firstName = this.form.firstName.trim();
    const lastName = this.form.lastName.trim();
    const groupId = Number(this.form.groupId);

    if (username.length < 3 || username.length > 64 || !USERNAME_RE.test(username)) {
      this.formError =
        'اسم المستخدم يجب أن يكون بين 3 و64 حرفاً ويحتوي على أحرف وأرقام ونقاط وشرطات سفلية وواصلات فقط.';
      return;
    }
    if (!firstName) {
      this.formError = 'الاسم الأول مطلوب.';
      return;
    }
    if (!groupId || groupId < 1) {
      this.formError = 'اختر مجموعة الصلاحيات.';
      return;
    }

    if (this.user) {
      const payload: UpdateSystemUserPayload = {
        username,
        firstName,
        lastName: lastName || null,
        groupId,
        isActive: this.form.isActive,
      };
      this.saving = true;
      this.usersApi.update(this.user.id, payload).subscribe({
        next: (updated) => {
          this.saving = false;
          this.notify.success('تم تحديث بيانات المستخدم بنجاح.');
          this.saved.emit(updated);
        },
        error: (err: unknown) => {
          this.saving = false;
          this.formError = this.extractErrorMessage(err, 'تعذر تحديث بيانات المستخدم.');
          this.cdr.detectChanges();
        },
      });
      return;
    }

    const password = this.form.password;
    if (password.length < 8 || !PASSWORD_RE.test(password)) {
      this.formError =
        'كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي على حرف كبير وصغير ورقم ورمز خاص.';
      return;
    }

    const payload: CreateSystemUserPayload = {
      username,
      firstName,
      lastName: lastName || undefined,
      password,
      groupId,
      isActive: this.form.isActive,
    };
    this.saving = true;
    this.usersApi.create(payload).subscribe({
      next: (created) => {
        this.saving = false;
        this.notify.success('تم إنشاء المستخدم بنجاح.');
        this.saved.emit(created);
      },
      error: (err: unknown) => {
        this.saving = false;
        this.formError = this.extractErrorMessage(err, 'تعذر إنشاء المستخدم.');
        this.cdr.detectChanges();
      },
    });
  }

  @HostListener('document:keydown.escape')
  protected close(): void {
    if (!this.saving) {
      this.closed.emit();
    }
  }

  private extractErrorMessage(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      const body = err.error as { message?: string | string[] } | null;
      if (Array.isArray(body?.message)) {
        return body.message.join('، ');
      }
      if (typeof body?.message === 'string' && body.message.trim()) {
        return body.message;
      }
    }
    return fallback;
  }
}
