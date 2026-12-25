import { Component, ElementRef, inject, OnDestroy, OnInit, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogService, DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { of, switchMap } from 'rxjs';
import { AppConfigService } from '@core/services/app-config.service';
import { NotificationService } from '@core/services/notification.service';
import { DialogHeading } from '@shared/components/dialog-heading/dialog-heading';
import { ImageCropDialog } from '@shared/components/image-crop-dialog/image-crop-dialog';
import { appDialogOptions } from '@shared/dialog/app-dialog-options';
import { RevealInvalidDirective } from '@shared/directives/reveal-invalid.directive';
import { scheduleShakeInvalidFormFields } from '@shared/utils/field-shake';
import { Agent, AgentPayload, City } from '../agent.models';
import { AgentsService } from '../agents.service';

export interface UpsertAgentData {
  agent: Agent | null;
}

const PHONE = /^[0-9+\s-]{8,30}$/;
const PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,128}$/;

@Component({
  selector: 'app-upsert-agent',
  standalone: true,
  imports: [ReactiveFormsModule, DialogHeading, RevealInvalidDirective],
  templateUrl: './upsert-agent.component.html',
  styleUrl: '../../stores/upsert-store/upsert-store.component.scss',
})
export class UpsertAgent implements OnInit, OnDestroy {
  private readonly api = inject(AgentsService);
  private readonly config = inject(AppConfigService);
  private readonly notifications = inject(NotificationService);
  private readonly dialogs = inject(DialogService);
  private readonly fb = inject(FormBuilder);
  protected readonly ref = inject(DynamicDialogRef);
  protected readonly agent =
    inject<DynamicDialogConfig<UpsertAgentData>>(DynamicDialogConfig).data?.agent ?? null;

  private readonly formElement = viewChild.required<ElementRef<HTMLFormElement>>('formElement');
  private cropRef: DynamicDialogRef<ImageCropDialog> | null = null;
  private avatar: Blob | null = null;
  private avatarUrl = this.agent?.avatarUrl ?? null;

  protected readonly cities = signal<City[]>([]);
  protected readonly saving = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly preview = signal<string | null>(this.config.mediaUrl(this.avatarUrl));

  protected readonly form = this.fb.nonNullable.group({
    firstName: [this.agent?.firstName ?? '', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
    lastName: [this.agent?.lastName ?? '', Validators.maxLength(100)],
    username: [
      this.agent?.username ?? '',
      [Validators.required, Validators.pattern(/^[a-zA-Z0-9._-]{3,64}$/)],
    ],
    password: ['', this.agent ? [] : [Validators.required, Validators.pattern(PASSWORD)]],
    phone: [this.agent?.phone ?? '', [Validators.required, Validators.pattern(PHONE)]],
    whatsappPhone: [this.agent?.whatsappPhone ?? '', Validators.pattern(PHONE)],
    cityId: [this.agent?.cityId ?? 0, Validators.min(1)],
    address: [this.agent?.address ?? '', Validators.maxLength(255)],
    isActive: [this.agent?.isActive ?? true],
  });

  ngOnInit(): void {
    this.api.cities().subscribe({ next: (cities) => this.cities.set(cities), error: () => undefined });
  }

  ngOnDestroy(): void {
    this.cropRef?.close();
    this.releasePreview();
  }

  protected copyPhone(): void {
    this.form.controls.whatsappPhone.setValue(this.form.controls.phone.value.trim());
  }

  protected pickAvatar(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      this.notifications.error('اختر صورة PNG أو JPG أو WEBP');
      return;
    }
    const ref = this.dialogs.open(
      ImageCropDialog,
      appDialogOptions<{ file: File }>({ width: '36rem', data: { file } }),
    );
    this.cropRef = ref;
    ref?.onClose.subscribe((blob: unknown) => {
      this.cropRef = null;
      if (blob instanceof Blob) {
        this.releasePreview();
        this.avatar = blob;
        this.preview.set(URL.createObjectURL(blob));
      }
    });
  }

  protected removeAvatar(): void {
    this.releasePreview();
    this.avatar = null;
    this.avatarUrl = null;
    this.preview.set(null);
  }

  protected save(): void {
    if (this.saving()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      scheduleShakeInvalidFormFields(this.formElement().nativeElement);
      return;
    }

    const value = this.form.getRawValue();
    this.saving.set(true);
    (this.avatar ? this.api.uploadAvatar(this.avatar) : of(this.avatarUrl))
      .pipe(
        switchMap((avatarUrl) => {
          // الصورة رُفعت؛ إعادة المحاولة بعد خطأ في الحفظ لا ترفعها مرة ثانية.
          this.avatar = null;
          this.avatarUrl = avatarUrl;
          const payload: AgentPayload = {
            username: value.username,
            firstName: value.firstName.trim(),
            lastName: value.lastName.trim() || null,
            phone: value.phone.trim(),
            whatsappPhone: value.whatsappPhone.trim() || null,
            cityId: Number(value.cityId),
            address: value.address.trim() || null,
            avatarUrl,
            isActive: value.isActive,
          };
          return this.agent
            ? this.api.update(this.agent.id, payload)
            : this.api.create({ ...payload, password: value.password });
        }),
      )
      .subscribe({
        next: () => {
          this.notifications.success(this.agent ? 'تم تحديث الوكيل' : 'تمت إضافة الوكيل');
          this.ref.close(true);
        },
        error: () => this.saving.set(false),
      });
  }

  private releasePreview(): void {
    const url = this.preview();
    if (url?.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  }
}
