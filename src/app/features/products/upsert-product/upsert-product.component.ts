import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { firstValueFrom } from 'rxjs';
import { NotificationService } from '@core/services/notification.service';
import { Store } from '@features/stores/store.models';
import { StoresService } from '@features/stores/stores.service';
import { DialogHeading } from '@shared/components/dialog-heading/dialog-heading';
import { RevealInvalidDirective } from '@shared/directives/reveal-invalid.directive';
import { Product, ProductCategory, ProductUpdatePayload } from '../product.models';
import { CURRENCY, toLatinDigits } from '../product.utils';
import { ProductsService } from '../products.service';

export interface UpsertProductData {
  mode: 'create' | 'edit' | 'copy';
  product: Product | null;
  categories: ProductCategory[];
}

/** صورة محفوظة لها `id`، وصورة جديدة لها `file` إلى أن تُرفع. */
interface Shot {
  key: string;
  src: string;
  id?: number;
  file?: File;
}

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function priceValidator(control: AbstractControl<string>): ValidationErrors | null {
  const value = toLatinDigits(control.value);
  if (!value) {
    return null;
  }
  return /^\d{1,9}(\.\d{1,3})?$/.test(value) && Number(value) > 0 ? null : { price: true };
}

function discountValidator(control: AbstractControl<string>): ValidationErrors | null {
  const discount = toLatinDigits(control.value);
  const price = toLatinDigits(control.parent?.get('price')?.value ?? '');
  return discount && price && Number(discount) >= Number(price) ? { notLower: true } : null;
}

@Component({
  selector: 'app-upsert-product',
  standalone: true,
  imports: [ReactiveFormsModule, DialogHeading, RevealInvalidDirective],
  templateUrl: './upsert-product.component.html',
  host: { class: 'prl-editor' },
})
export class UpsertProduct implements OnInit, OnDestroy {
  private readonly api = inject(ProductsService);
  private readonly storesApi = inject(StoresService);
  private readonly notifications = inject(NotificationService);
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject<DynamicDialogRef<UpsertProduct>>(DynamicDialogRef);
  private readonly data = inject<DynamicDialogConfig<UpsertProductData>>(DynamicDialogConfig).data!;

  protected readonly currency = CURRENCY;
  protected readonly accept = IMAGE_TYPES.join(',');
  protected readonly editing = this.data.mode === 'edit';
  protected readonly stores = signal<Pick<Store, 'id' | 'name'>[]>([]);
  protected readonly storesFailed = signal(false);
  protected readonly saving = signal(false);
  protected readonly problem = signal('');
  protected readonly dragOver = signal(false);
  protected readonly shots = signal<Shot[]>([]);
  protected readonly primaryKey = signal<string | null>(null);

  /** بعد أول حفظ ناجح يصبح أي حفظ لاحق تعديلًا، فلا يتكرر المنتج إذا فشلت صورة. */
  private savedId = this.editing ? (this.data.product?.id ?? null) : null;
  private savedPrimaryId: number | null = null;
  private removedIds: number[] = [];
  private changed = false;
  private destroyed = false;
  private keySeed = 0;

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    sku: ['', [Validators.maxLength(64)]],
    storeId: [0, [Validators.min(1)]],
    categoryId: [0, [Validators.min(1)]],
    price: ['', [Validators.required, priceValidator]],
    discountPrice: ['', [priceValidator, discountValidator]],
    shortDescription: ['', [Validators.maxLength(300)]],
    description: [''],
    isActive: [true],
    isAvailable: [true],
    isFeatured: [false],
    sortOrder: [0, [Validators.required, Validators.pattern(/^\d{1,6}$/)]],
  });

  private readonly storeId = toSignal(this.form.controls.storeId.valueChanges, { initialValue: 0 });
  protected readonly categories = computed(() =>
    this.data.categories.filter((category) => category.storeIds.includes(Number(this.storeId()))),
  );

  constructor() {
    this.form.controls.storeId.valueChanges.pipe(takeUntilDestroyed()).subscribe((storeId) => {
      const category = this.form.controls.categoryId;
      const linked = this.data.categories.some(
        (item) => item.id === Number(category.value) && item.storeIds.includes(Number(storeId)),
      );
      if (!linked) {
        category.setValue(0);
      }
    });
    this.form.controls.price.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.form.controls.discountPrice.updateValueAndValidity());
  }

  ngOnInit(): void {
    const product = this.data.product;
    if (product) {
      this.fill(product);
    }
    if (this.editing) {
      // الخادم لا يسمح بنقل المنتج إلى محل آخر.
      this.form.controls.storeId.disable({ emitEvent: false });
      this.stores.set([
        { id: product!.storeId, name: product!.store?.name ?? 'محل غير متاح' },
      ]);
    } else {
      this.loadStores();
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.shots().forEach((shot) => this.release(shot));
  }

  protected loadStores(): void {
    this.storesFailed.set(false);
    this.storesApi.list().subscribe({
      next: (stores) => this.stores.set(stores),
      error: () => this.storesFailed.set(true),
    });
  }

  protected title(): string {
    return this.editing ? 'تعديل المنتج' : 'إضافة منتج';
  }

  protected subtitle(): string {
    return this.editing
      ? (this.data.product?.name ?? '')
      : 'أضف صنف هدية جديدًا إلى أحد المحلات';
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  protected close(): void {
    this.dialogRef.close(this.changed);
  }

  protected onFiles(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.addFiles([...(input.files ?? [])]);
    input.value = '';
  }

  protected onDrag(event: DragEvent): void {
    event.preventDefault();
    this.dragOver.set(true);
  }

  protected onDragLeave(event: DragEvent): void {
    const zone = event.currentTarget as HTMLElement;
    if (!(event.relatedTarget instanceof Node && zone.contains(event.relatedTarget))) {
      this.dragOver.set(false);
    }
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragOver.set(false);
    if (!this.saving()) {
      this.addFiles([...(event.dataTransfer?.files ?? [])]);
    }
  }

  protected removeShot(shot: Shot): void {
    if (shot.id) {
      this.removedIds.push(shot.id);
    }
    this.release(shot);
    this.shots.update((shots) => shots.filter((item) => item !== shot));
    if (this.primaryKey() === shot.key) {
      this.primaryKey.set(this.shots()[0]?.key ?? null);
    }
  }

  protected async save(): Promise<void> {
    if (this.form.invalid || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.problem.set('');
    try {
      const saved = await this.saveProduct();
      this.savedId = saved.id;
      this.changed = true;
    } catch {
      // رسالة الخادم تظهر كإشعار من معترض الأخطاء.
      this.problem.set('لم يُحفظ المنتج. راجع البيانات ثم حاول مرة أخرى.');
      this.saving.set(false);
      return;
    }
    try {
      await this.saveImages(this.savedId);
    } catch {
      this.problem.set('حُفظت بيانات المنتج، لكن لم تكتمل الصور. اضغط «حفظ المنتج» لإعادة المحاولة.');
      this.saving.set(false);
      return;
    }
    this.saving.set(false);
    this.notifications.success(this.editing ? 'تم تحديث المنتج' : 'تمت إضافة المنتج');
    this.dialogRef.close(this.savedId);
  }

  private saveProduct(): Promise<Product> {
    const raw = this.form.getRawValue();
    const payload: ProductUpdatePayload = {
      categoryId: Number(raw.categoryId),
      name: raw.name.trim(),
      sku: raw.sku.trim() || null,
      price: toLatinDigits(raw.price),
      discountPrice: toLatinDigits(raw.discountPrice) || null,
      shortDescription: raw.shortDescription.trim() || null,
      description: raw.description.trim() || null,
      isActive: raw.isActive,
      isAvailable: raw.isAvailable,
      isFeatured: raw.isFeatured,
      sortOrder: Number(raw.sortOrder),
    };
    return firstValueFrom(
      this.savedId
        ? this.api.update(this.savedId, payload)
        : this.api.create({ ...payload, storeId: Number(raw.storeId) }),
    );
  }

  /** كل خطوة ناجحة تُسجَّل فورًا حتى لا تتكرر عند إعادة المحاولة. */
  private async saveImages(productId: number): Promise<void> {
    while (this.removedIds.length) {
      await firstValueFrom(this.api.deleteImage(this.removedIds[0]));
      this.removedIds.shift();
    }
    for (const shot of this.shots()) {
      if (shot.file) {
        const image = await firstValueFrom(this.api.uploadImage(productId, shot.file));
        this.shots.update((shots) =>
          shots.map((item) =>
            item.key === shot.key ? { key: item.key, src: item.src, id: image.id } : item,
          ),
        );
        if (image.isPrimary) {
          this.savedPrimaryId = image.id;
        }
      }
    }
    const primary = this.shots().find((shot) => shot.key === this.primaryKey());
    if (primary?.id && primary.id !== this.savedPrimaryId) {
      await firstValueFrom(this.api.setPrimaryImage(primary.id));
      this.savedPrimaryId = primary.id;
    }
  }

  private fill(product: Product): void {
    const copy = this.data.mode === 'copy';
    this.form.patchValue({
      storeId: product.storeId,
      name: copy ? `${product.name} (نسخة)` : product.name,
      sku: copy ? '' : (product.sku ?? ''),
      price: String(Number(product.price)),
      discountPrice: product.discountPrice == null ? '' : String(Number(product.discountPrice)),
      shortDescription: product.shortDescription ?? '',
      description: product.description ?? '',
      isActive: product.isActive,
      isAvailable: product.isAvailable,
      isFeatured: product.isFeatured,
      sortOrder: product.sortOrder,
    });
    if (this.data.categories.some((c) => c.id === product.categoryId && c.storeIds.includes(product.storeId))) {
      this.form.controls.categoryId.setValue(product.categoryId);
    }

    const images = product.images ?? [];
    if (copy) {
      void this.copyImages(images.map((image) => image.url));
      return;
    }
    this.shots.set(
      images.map((image) => ({
        key: this.nextKey(),
        id: image.id,
        src: this.api.imageSrc(image.url) ?? '',
      })),
    );
    const primaryIndex = Math.max(0, images.findIndex((image) => image.isPrimary));
    this.savedPrimaryId = images[primaryIndex]?.id ?? null;
    this.primaryKey.set(this.shots()[primaryIndex]?.key ?? null);
  }

  /** النسخة تحصل على ملفات مستقلة، فلا يؤثر حذف صور الأصل عليها. */
  private async copyImages(urls: string[]): Promise<void> {
    try {
      const files = await Promise.all(
        urls.map(async (url) => {
          const response = await fetch(this.api.imageSrc(url) ?? '');
          if (!response.ok) {
            throw new Error(String(response.status));
          }
          const blob = await response.blob();
          return new File([blob], url.split('/').pop() ?? 'image', { type: blob.type });
        }),
      );
      if (!this.destroyed) {
        this.addFiles(files);
      }
    } catch {
      this.notifications.warn('تعذر نسخ صور المنتج', 'يمكنك إضافة الصور يدويًا.');
    }
  }

  private addFiles(files: File[]): void {
    const valid = files.filter((file) => IMAGE_TYPES.includes(file.type) && file.size <= MAX_IMAGE_BYTES);
    if (valid.length < files.length) {
      this.notifications.error('بعض الملفات لم تُضف', 'اختر صور JPG أو PNG أو WEBP أو GIF بحجم أقصى 5 ميجابايت.');
    }
    this.shots.update((shots) => [
      ...shots,
      ...valid.map((file) => ({ key: this.nextKey(), file, src: URL.createObjectURL(file) })),
    ]);
    if (!this.primaryKey()) {
      this.primaryKey.set(this.shots()[0]?.key ?? null);
    }
  }

  private nextKey(): string {
    this.keySeed += 1;
    return `shot-${this.keySeed}`;
  }

  private release(shot: Shot): void {
    if (shot.src.startsWith('blob:')) {
      URL.revokeObjectURL(shot.src);
    }
  }
}
