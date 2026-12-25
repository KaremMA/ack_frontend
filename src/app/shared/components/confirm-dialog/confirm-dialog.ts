import { Component, inject } from '@angular/core';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { DialogHeading } from '@shared/components/dialog-heading/dialog-heading';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmLabel: string;
  icon: string;
  tone?: 'danger' | 'success';
}

/** يُغلق بالقيمة true عند التأكيد فقط. */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [DialogHeading],
  template: `
    <div class="app-dialog-frame">
      <app-dialog-heading [title]="data.title" [icon]="data.icon" />
      <div class="basalt-dialog-body">
        <p class="m-0">{{ data.message }}</p>
      </div>
      <footer class="basalt-dialog-foot">
        <button type="button" class="btn btn-outline-secondary" (click)="ref.close(false)">إلغاء</button>
        <button type="button" class="btn" [class]="'btn-' + (data.tone ?? 'danger')" (click)="ref.close(true)">
          <i aria-hidden="true" [class]="data.icon"></i>{{ data.confirmLabel }}
        </button>
      </footer>
    </div>
  `,
})
export class ConfirmDialog {
  protected readonly ref = inject(DynamicDialogRef);
  protected readonly data = inject<DynamicDialogConfig<ConfirmDialogData>>(DynamicDialogConfig).data!;
}
