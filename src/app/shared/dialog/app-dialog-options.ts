import { DynamicDialogConfig } from 'primeng/dynamicdialog';

export function appDialogOptions<Data = unknown>(
  options: DynamicDialogConfig<Data> = {},
): DynamicDialogConfig<Data> {
  return {
    modal: true,
    draggable: false,
    resizable: false,
    closable: false,
    showHeader: false,
    rtl: true,
    closeOnEscape: true,
    dismissableMask: false,
    width: '42rem',
    breakpoints: { '768px': '95vw' },
    contentStyle: { overflow: 'hidden', padding: '0' },
    ...options,
    styleClass: options.styleClass ? `app-dialog ${options.styleClass}` : 'app-dialog',
  };
}
