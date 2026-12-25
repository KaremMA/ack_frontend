import { Component, inject, signal } from '@angular/core';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { DialogHeading } from '@shared/components/dialog-heading/dialog-heading';

export interface OrderReasonData {
  title: string;
  message: string;
  confirmLabel: string;
  icon: string;
}

/** يُغلق بنص السبب عند التأكيد فقط. */
@Component({
  selector: 'app-order-reason',
  standalone: true,
  imports: [DialogHeading],
  template: `
    <div class="app-dialog-frame">
      <app-dialog-heading [title]="data.title" [subtitle]="data.message" [icon]="data.icon" />
      <div class="basalt-dialog-body">
        <label class="form-label" for="order-reason">السبب</label>
        <textarea
          #field
          id="order-reason"
          class="form-control"
          rows="3"
          maxlength="500"
          (input)="reason.set(field.value.trim())"
        ></textarea>
      </div>
      <footer class="basalt-dialog-foot">
        <button type="button" class="btn btn-outline-secondary" (click)="ref.close()">رجوع</button>
        <button type="button" class="btn btn-danger" [disabled]="!reason()" (click)="ref.close(reason())">
          <i aria-hidden="true" [class]="data.icon"></i>{{ data.confirmLabel }}
        </button>
      </footer>
    </div>
  `,
})
export class OrderReason {
  protected readonly ref = inject(DynamicDialogRef);
  protected readonly data = inject<DynamicDialogConfig<OrderReasonData>>(DynamicDialogConfig).data!;
  protected readonly reason = signal('');
}
