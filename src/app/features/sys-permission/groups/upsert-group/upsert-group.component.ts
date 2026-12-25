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
  CreatePermissionGroupPayload,
  PermissionGroup,
  UpdatePermissionGroupPayload,
} from '@core/models/groups.models';
import { GroupsApiService } from '@core/services/groups.service';

const GROUP_CODE_RE = /^[A-Z][A-Z0-9_]*$/;

@Component({
  selector: 'app-upsert-group',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './upsert-group.component.html',
  styleUrl: './upsert-group.component.scss',
})
export class UpsertGroupComponent implements OnChanges {
  private readonly groupsApi = inject(GroupsApiService);
  private readonly notify = inject(NotificationService);
  private readonly cdr = inject(ChangeDetectorRef);

  @Input() group: PermissionGroup | null = null;
  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly saved = new EventEmitter<PermissionGroup>();

  protected saving = false;
  protected formError = '';
  protected form = {
    name: '',
    code: '',
    description: '',
    isActive: true,
  };

  protected get isEditMode(): boolean {
    return this.group !== null;
  }

  ngOnChanges(): void {
    this.formError = '';
    if (this.group) {
      this.form = {
        name: this.group.name,
        code: this.group.code,
        description: this.group.description ?? '',
        isActive: this.group.isActive,
      };
    } else {
      this.form = {
        name: '',
        code: '',
        description: '',
        isActive: true,
      };
    }
  }

  protected submit(): void {
    this.formError = '';
    const name = this.form.name.trim();
    const code = this.form.code.trim().toUpperCase();
    const description = this.form.description.trim();

    if (name.length < 2 || name.length > 150) {
      this.formError = 'اسم المجموعة يجب أن يكون بين حرفين و150 حرفاً.';
      return;
    }

    if (description.length > 500) {
      this.formError = 'الوصف يجب ألا يتجاوز 500 حرف.';
      return;
    }

    if (this.group) {
      const payload: UpdatePermissionGroupPayload = {
        name,
        description: description || null,
        isActive: this.form.isActive,
      };
      this.saving = true;
      this.groupsApi.update(this.group.id, payload).subscribe({
        next: (updated) => {
          this.saving = false;
          this.notify.success('تم تحديث بيانات المجموعة بنجاح.');
          this.saved.emit(updated);
        },
        error: (err: unknown) => {
          this.saving = false;
          this.formError = this.extractErrorMessage(err, 'تعذر تحديث بيانات المجموعة.');
          this.cdr.detectChanges();
        },
      });
      return;
    }

    if (code && (code.length < 2 || code.length > 64 || !GROUP_CODE_RE.test(code))) {
      this.formError =
        'رمز المجموعة يجب أن يبدأ بحرف لاتيني كبير ويحتوي أحرفاً إنجليزية كبيرة وأرقاماً وشرطات سفلية فقط (مثال: STORE_MANAGER).';
      return;
    }

    const payload: CreatePermissionGroupPayload = {
      name,
      ...(code ? { code } : {}),
      ...(description ? { description } : {}),
    };
    this.saving = true;
    this.groupsApi.create(payload).subscribe({
      next: (created) => {
        this.saving = false;
        this.notify.success('تم إنشاء المجموعة بنجاح.');
        this.saved.emit(created);
      },
      error: (err: unknown) => {
        this.saving = false;
        this.formError = this.extractErrorMessage(err, 'تعذر إنشاء المجموعة.');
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
