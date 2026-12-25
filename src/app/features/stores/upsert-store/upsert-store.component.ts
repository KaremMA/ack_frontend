import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogService, DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { AppConfigService } from '@core/services/app-config.service';
import { NotificationService } from '@core/services/notification.service';
import { DialogHeading } from '@shared/components/dialog-heading/dialog-heading';
import { ImageCropDialog } from '@shared/components/image-crop-dialog/image-crop-dialog';
import { appDialogOptions } from '@shared/dialog/app-dialog-options';
import { RevealInvalidDirective } from '@shared/directives/reveal-invalid.directive';
import { scheduleShakeInvalidFormFields } from '@shared/utils/field-shake';
import { Store, StoreActivity, StoreCity } from '../store.models';
import { StoresService } from '../stores.service';

@Component({
  selector: 'app-upsert-store',
  standalone: true,
  imports: [ReactiveFormsModule, DialogHeading, RevealInvalidDirective],
  templateUrl: './upsert-store.component.html',
  styleUrl: './upsert-store.component.scss',
})
export class UpsertStore implements OnInit, OnDestroy {
  private readonly storesApi = inject(StoresService);
  private readonly config = inject(AppConfigService);
  private readonly notifications = inject(NotificationService);
  private readonly fb = inject(FormBuilder);
  private readonly dialogs = inject(DialogService);
  private readonly dialogRef = inject(DynamicDialogRef<UpsertStore>);
  private readonly dialogConfig = inject(DynamicDialogConfig<{ store: Store | null }>);

  protected readonly cities = signal<StoreCity[]>([]);
  protected readonly activities = signal<StoreActivity[]>([]);
  protected readonly saving = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly logoUrl = signal<string | null>(null);
  protected readonly logoDragOver = signal(false);
  protected readonly croppedPreview = signal<string | null>(null);
  private croppedLogo: Blob | null = null;
  private cropRef: DynamicDialogRef<ImageCropDialog> | null = null;

  protected readonly dialogTitle = computed(() => (this.editingId() ? 'تعديل متجر' : 'إضافة متجر'));

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(160)]],
    phone: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(30)]],
    phoneSecondary: ['', [Validators.pattern(/^$|^[0-9+\s-]{8,30}$/)]],
    whatsappPhone: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(30)]],
    cityId: [0, [Validators.required, Validators.min(1)]],
    activityId: [0, [Validators.required, Validators.min(1)]],
    isActive: [true],
  });

  ngOnInit(): void {
    const store = this.dialogConfig.data?.store ?? null;
    if (store) {
      this.editingId.set(store.id);
      this.logoUrl.set(store.logoUrl);
      this.form.reset({
        name: store.name,
        phone: store.phone ?? '',
        phoneSecondary: store.phoneSecondary ?? '',
        whatsappPhone: store.whatsappPhone ?? '',
        cityId: store.cityId ?? 0,
        activityId: store.activityId ?? 0,
        isActive: store.isActive,
      });
    }

    this.storesApi.cities().subscribe({
      next: (cities) => this.cities.set(cities),
    });
    this.storesApi.activities().subscribe({
      next: (activities) => this.activities.set(activities),
    });
  }

  ngOnDestroy(): void {
    this.cropRef?.close();
    this.clearCrop();
  }

  protected onLogoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.openLogoCrop(input.files?.[0] ?? null);
  }

  protected onLogoDrag(event: DragEvent): void {
    event.preventDefault();
    this.logoDragOver.set(true);
  }

  protected onLogoDragLeave(event: DragEvent): void {
    const zone = event.currentTarget as HTMLElement;
    if (event.relatedTarget instanceof Node && zone.contains(event.relatedTarget)) {
      return;
    }
    this.logoDragOver.set(false);
  }

  protected onLogoDrop(event: DragEvent): void {
    event.preventDefault();
    this.logoDragOver.set(false);
    this.openLogoCrop(event.dataTransfer?.files?.[0] ?? null);
  }

  protected copyPhoneToWhatsapp(): void {
    const phone = this.form.controls.phone.value.trim();
    if (!phone) {
      this.notifications.error('أدخل الهاتف الأول أولاً');
      return;
    }
    this.form.controls.whatsappPhone.setValue(phone);
    this.form.controls.whatsappPhone.markAsDirty();
    this.form.controls.whatsappPhone.markAsTouched();
  }

  protected closeForm(): void {
    this.dialogRef.close(false);
  }

  protected save(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      scheduleShakeInvalidFormFields(document.getElementById('store-form'));
      return;
    }

    const editingId = this.editingId();
    this.saving.set(true);
    const persist = (logoUrl: string | null) => {
      const payload = {
        name: this.form.controls.name.value.trim(),
        logoUrl,
        phone: this.form.controls.phone.value.trim(),
        phoneSecondary: this.form.controls.phoneSecondary.value.trim() || null,
        whatsappPhone: this.form.controls.whatsappPhone.value.trim(),
        cityId: Number(this.form.controls.cityId.value),
        activityId: Number(this.form.controls.activityId.value),
        isActive: this.form.controls.isActive.value,
      };
      const request = editingId
        ? this.storesApi.update(editingId, payload)
        : this.storesApi.create(payload);
      request.subscribe({
        next: () => {
          this.saving.set(false);
          this.notifications.success(editingId ? 'تم تحديث المتجر' : 'تم إضافة المتجر');
          this.dialogRef.close(true);
        },
        error: () => {
          this.saving.set(false);
        },
      });
    };

    if (this.croppedLogo) {
      this.storesApi.uploadLogo(this.croppedLogo).subscribe({
        next: (logoUrl) => persist(logoUrl || null),
        error: () => this.saving.set(false),
      });
      return;
    }

    persist(this.logoUrl());
  }

  protected previewLogo(): string | null {
    return this.croppedPreview() ?? this.logoSrc(this.logoUrl());
  }

  private openLogoCrop(file: File | null): void {
    if (!file) {
      return;
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      this.notifications.error('اختر صورة PNG أو JPG أو WEBP');
      return;
    }

    this.cropRef?.close();
    const ref = this.dialogs.open(
      ImageCropDialog,
      appDialogOptions<{ file: File }>({
        width: '36rem',
        data: { file },
      }),
    );
    this.cropRef = ref;
    ref?.onClose.subscribe((blob) => {
      this.cropRef = null;
      if (blob instanceof Blob) {
        this.applyCrop(blob);
        return;
      }
      this.clearLogoInput();
    });
  }

  private applyCrop(blob: Blob): void {
    const previous = this.croppedPreview();
    if (previous) {
      URL.revokeObjectURL(previous);
    }
    this.croppedLogo = blob;
    this.croppedPreview.set(URL.createObjectURL(blob));
  }

  private clearLogoInput(): void {
    const input = document.getElementById('store-logo-file') as HTMLInputElement | null;
    if (input) {
      input.value = '';
    }
  }

  private clearCrop(): void {
    const previous = this.croppedPreview();
    if (previous) {
      URL.revokeObjectURL(previous);
    }
    this.croppedPreview.set(null);
    this.croppedLogo = null;
  }

  private logoSrc(logoUrl: string | null): string | null {
    const value = logoUrl?.trim();
    if (!value) {
      return null;
    }
    if (/^https?:\/\//i.test(value) || value.startsWith('/')) {
      return value;
    }
    const origin = this.config.apiBaseUrl.replace(/\/api\/v1\/?$/, '');
    return `${origin}/${value.replace(/^\//, '')}`;
  }
}
