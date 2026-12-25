import { Component, inject, input } from '@angular/core';
import { DynamicDialogRef } from 'primeng/dynamicdialog';

@Component({
  selector: 'app-dialog-heading',
  standalone: true,
  templateUrl: './dialog-heading.html',
})
export class DialogHeading {
  private readonly dialogRef = inject(DynamicDialogRef);

  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly icon = input('bi bi-window');

  protected close(): void {
    this.dialogRef.close();
  }
}
