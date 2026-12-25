import { Component, inject } from '@angular/core';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { NotificationService } from '@core/services/notification.service';
import { DialogHeading } from '@shared/components/dialog-heading/dialog-heading';

export interface AgentPasswordData {
  name: string;
  username: string;
  password: string;
}

@Component({
  selector: 'app-agent-password',
  standalone: true,
  imports: [DialogHeading],
  template: `
    <div class="app-dialog-frame">
      <app-dialog-heading
        title="كلمة المرور المؤقتة"
        subtitle="انسخها الآن، فلن تظهر مرة أخرى."
        icon="bi bi-key"
      />
      <div class="basalt-dialog-body">
        <p>أرسل هذه البيانات إلى {{ data.name }}. اسم المستخدم: <bdi>{{ data.username }}</bdi></p>
        <label class="form-label" for="agent-temp-password">كلمة المرور</label>
        <div class="input-group" dir="ltr">
          <input
            #field
            id="agent-temp-password"
            class="form-control"
            type="text"
            readonly
            [value]="data.password"
            (focus)="field.select()"
          />
          <button type="button" class="btn btn-outline-secondary" (click)="copy(field)">
            <i aria-hidden="true" class="bi bi-clipboard"></i>نسخ
          </button>
        </div>
      </div>
      <footer class="basalt-dialog-foot">
        <button type="button" class="btn btn-primary" (click)="ref.close()">تم</button>
      </footer>
    </div>
  `,
})
export class AgentPassword {
  private readonly notifications = inject(NotificationService);
  protected readonly ref = inject(DynamicDialogRef);
  protected readonly data = inject<DynamicDialogConfig<AgentPasswordData>>(DynamicDialogConfig).data!;

  protected async copy(field: HTMLInputElement): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.data.password);
      this.notifications.success('تم نسخ كلمة المرور');
    } catch {
      field.select();
      this.notifications.warn('تعذر النسخ التلقائي', 'الكلمة محددة الآن، انسخها بـ Ctrl+C');
    }
  }
}
