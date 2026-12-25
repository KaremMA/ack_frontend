import { Component } from '@angular/core';
import { type ColDef, type GridOptions, type ICellRendererParams } from 'ag-grid-community';
import { basaltGridOptions } from '@shared/grid/basalt-grid';

interface ToolRow {
  product: string;
  category: string;
  status: 'متاح' | 'منخفض' | 'نافد';
  date: string;
}

const STATUS_BADGE: Record<ToolRow['status'], string> = {
  متاح: 'text-bg-success',
  منخفض: 'text-bg-warning',
  نافد: 'text-bg-danger',
};

function statusBadge(params: ICellRendererParams<ToolRow, ToolRow['status']>): HTMLElement {
  const badge = document.createElement('span');
  const status = params.value ?? 'متاح';
  badge.className = `badge ${STATUS_BADGE[status]}`;
  badge.textContent = status;
  return badge;
}

function rowActions(): HTMLElement {
  const actions = document.createElement('div');
  actions.className = 'basalt-row-actions';
  actions.innerHTML =
    '<button type="button" class="btn btn-icon" aria-label="عرض"><i class="bi bi-eye"></i></button>' +
    '<button type="button" class="btn btn-icon" aria-label="تعديل"><i class="bi bi-pencil"></i></button>';
  return actions;
}

@Component({
  selector: 'app-tools-page',
  standalone: false,
  templateUrl: './tools.page.html',
  styleUrl: './tools.page.scss',
})
export class ToolsPage {
  protected readonly columnDefs: ColDef<ToolRow>[] = [
    { field: 'product', headerName: 'المنتج', flex: 1.4, minWidth: 160 },
    { field: 'category', headerName: 'التصنيف', flex: 1, minWidth: 120 },
    {
      field: 'status',
      headerName: 'الحالة',
      width: 130,
      flex: 0,
      cellRenderer: statusBadge,
      cellStyle: { display: 'flex', alignItems: 'center' },
    },
    { field: 'date', headerName: 'التاريخ', width: 140, flex: 0 },
    {
      headerName: 'إجراءات',
      width: 120,
      flex: 0,
      sortable: false,
      filter: false,
      cellRenderer: rowActions,
      cellStyle: { display: 'flex', alignItems: 'center' },
    },
  ];

  protected readonly rowData: ToolRow[] = [
    { product: 'صندوق هدايا وردي', category: 'تغليف', status: 'متاح', date: '2026-12-01' },
    { product: 'شمعة معطرة', category: 'ديكور', status: 'منخفض', date: '2026-12-02' },
    { product: 'بطاقة تهنئة', category: 'قرطاسية', status: 'نافد', date: '2026-12-03' },
    { product: 'باقة ورد مجفف', category: 'زهور', status: 'متاح', date: '2026-12-04' },
    { product: 'كوب سيراميك', category: 'منزل', status: 'متاح', date: '2026-12-05' },
    { product: 'علبة شوكولاتة', category: 'حلويات', status: 'منخفض', date: '2026-12-06' },
    { product: 'وشاح حريري', category: 'أزياء', status: 'نافد', date: '2026-12-07' },
    { product: 'دفتر ملاحظات', category: 'قرطاسية', status: 'متاح', date: '2026-12-08' },
    { product: 'مزهرية زجاجية', category: 'ديكور', status: 'متاح', date: '2026-12-09' },
    { product: 'طقم شاي', category: 'منزل', status: 'منخفض', date: '2026-12-10' },
    { product: 'عطر صغير', category: 'عناية', status: 'متاح', date: '2026-12-11' },
    { product: 'إطار صورة', category: 'ديكور', status: 'نافد', date: '2026-12-12' },
  ];

  protected readonly gridOptions: GridOptions<ToolRow> = basaltGridOptions<ToolRow>();
}
