import { Component, computed, effect, inject, signal } from '@angular/core';
import { ImageCroppedEvent, ImageCropperComponent, ImageTransform } from 'ngx-image-cropper';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { DialogHeading } from '../dialog-heading/dialog-heading';

@Component({
  selector: 'app-image-crop-dialog',
  standalone: true,
  imports: [DialogHeading, ImageCropperComponent],
  templateUrl: './image-crop-dialog.html',
  styleUrl: './image-crop-dialog.scss',
})
export class ImageCropDialog {
  private readonly dialogRef = inject(DynamicDialogRef<ImageCropDialog>);
  private readonly dialogConfig = inject(DynamicDialogConfig<{ file: File }>);

  protected readonly imageFile = signal<File | null>(this.dialogConfig.data?.file ?? null);
  protected readonly title = 'قص الصورة';
  protected readonly subtitle = 'مربع القص ثابت 512×512 بكسل. حرّك الصورة داخل الإطار.';

  protected readonly scale = signal(1);
  protected readonly rotation = signal(0);
  protected readonly flipH = signal(false);
  protected readonly flipV = signal(false);
  protected readonly translateH = signal(0);
  protected readonly translateV = signal(0);
  private latestBlob: Blob | null = null;

  protected readonly transform = computed<ImageTransform>(() => ({
    scale: this.scale(),
    flipH: this.flipH(),
    flipV: this.flipV(),
    translateH: this.translateH(),
    translateV: this.translateV(),
  }));

  constructor() {
    effect(() => {
      if (this.imageFile()) {
        this.reset();
      }
    });
  }

  protected onCropped(event: ImageCroppedEvent): void {
    this.latestBlob = event.blob ?? null;
  }

  protected onTransform(transform: ImageTransform): void {
    this.translateH.set(transform.translateH ?? 0);
    this.translateV.set(transform.translateV ?? 0);
  }

  protected onScale(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.scale.set(value);
  }

  protected zoom(delta: number): void {
    const next = Math.min(3, Math.max(0.2, Number((this.scale() + delta).toFixed(2))));
    this.scale.set(next);
  }

  protected rotate(): void {
    this.rotation.update((value) => (value + 1) % 4);
  }

  protected toggleFlipH(): void {
    this.flipH.update((value) => !value);
  }

  protected toggleFlipV(): void {
    this.flipV.update((value) => !value);
  }

  protected reset(): void {
    this.scale.set(1);
    this.rotation.set(0);
    this.flipH.set(false);
    this.flipV.set(false);
    this.translateH.set(0);
    this.translateV.set(0);
    this.latestBlob = null;
  }

  protected confirm(): void {
    if (!this.latestBlob) {
      return;
    }
    void this.closeSquareLogo(this.latestBlob);
  }

  private async closeSquareLogo(blob: Blob): Promise<void> {
    const square = await squarePng(blob, 512);
    this.dialogRef.close(square);
  }

  protected cancel(): void {
    this.dialogRef.close();
  }
}

async function squarePng(blob: Blob, size: number): Promise<Blob> {
  const bitmap = await createImageBitmap(blob);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) {
      return blob;
    }
    context.drawImage(bitmap, 0, 0, size, size);
    const output = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    return output ?? blob;
  } finally {
    bitmap.close();
  }
}
