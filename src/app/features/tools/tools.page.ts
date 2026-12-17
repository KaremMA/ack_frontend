import { Component } from '@angular/core';
import { AgGridAngular } from 'ag-grid-angular';
import {
  AllCommunityModule,
  ModuleRegistry,
  iconOverrides,
  themeQuartz,
  type ColDef,
  type GridOptions,
  type ICellRendererParams,
} from 'ag-grid-community';

ModuleRegistry.registerModules([AllCommunityModule]);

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

const bootstrapIcons = iconOverrides({
  type: 'font',
  family: 'bootstrap-icons',
  icons: {
    asc: '\uf235',
    desc: '\uf229',
    aasc: '\uf235',
    adesc: '\uf229',
    up: '\uf148',
    down: '\uf128',
    'small-up': '\uf286',
    'small-down': '\uf282',
    none: '\uf127',
    filter: '\uf3e1',
    first: '\uf27f',
    previous: '\uf284',
    next: '\uf285',
    last: '\uf280',
    left: '\uf284',
    right: '\uf285',
    'small-left': '\uf284',
    'small-right': '\uf285',
    menu: '\uf5d3',
    'menu-alt': '\uf5d3',
    'chevron-down': '\uf282',
    'chevron-up': '\uf286',
    'chevron-left': '\uf284',
    'chevron-right': '\uf285',
    search: '\uf52a',
    cancel: '\uf659',
    cross: '\uf659',
  },
});

const basaltGridTheme = themeQuartz
  .withParams({
    browserColorScheme: 'light',
    fontFamily: "'Cairo', 'Segoe UI', Tahoma, sans-serif",
    fontSize: 14,
    headerFontSize: 14,
    headerFontWeight: 600,
    accentColor: '#6d3fe0',
    backgroundColor: '#ffffff',
    foregroundColor: '#191430',
    chromeBackgroundColor: '#ffffff',
    headerBackgroundColor: '#f3f1fb',
    headerTextColor: '#191430',
    borderColor: 'rgba(38, 28, 70, 0.09)',
    oddRowBackgroundColor: '#faf9fd',
    rowHoverColor: '#f3f1fb',
    selectedRowBackgroundColor: 'rgba(109, 63, 224, 0.12)',
    borderRadius: 10,
    wrapperBorderRadius: 12,
    rangeSelectionBorderColor: 'transparent',
    rangeSelectionBorderWidth: 0,
  })
  .withPart(bootstrapIcons);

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
  imports: [AgGridAngular],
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

  protected readonly gridOptions: GridOptions<ToolRow> = {
    theme: basaltGridTheme,
    enableRtl: true,
    domLayout: 'autoHeight',
    pagination: true,
    paginationPageSize: 8,
    paginationPageSizeSelector: [8, 12, 20],
    animateRows: true,
    suppressCellFocus: true,
    defaultColDef: {
      sortable: true,
      filter: true,
      resizable: true,
    },
    localeText: {
      page: 'صفحة',
      more: 'المزيد',
      to: 'إلى',
      of: 'من',
      number: 'رقم',
      next: 'التالي',
      last: 'الأخيرة',
      first: 'الأولى',
      previous: 'السابق',
      nextPage: 'الصفحة التالية',
      lastPage: 'الصفحة الأخيرة',
      firstPage: 'الصفحة الأولى',
      previousPage: 'الصفحة السابقة',
      tooltipNextPage: 'الصفحة التالية',
      tooltipLastPage: 'الصفحة الأخيرة',
      tooltipFirstPage: 'الصفحة الأولى',
      tooltipPreviousPage: 'الصفحة السابقة',
      pageSizeSelectorLabel: 'حجم الصفحة:',
      ariaPageSizeSelectorLabel: 'حجم الصفحة',
      ariaPageSizeSelectorDescription: 'تغيير حجم الصفحة يحدّث الصفوف الظاهرة في الجدول',
      ariaPaginationPanelLabel: 'ترقيم الجدول',
      loadingOoo: 'جارٍ التحميل...',
      noRowsToShow: 'لا توجد صفوف',
      filterOoo: 'تصفية...',
      applyFilter: 'تطبيق',
      clearFilter: 'مسح',
      resetFilter: 'إعادة تعيين',
      cancelFilter: 'إلغاء',
      equals: 'يساوي',
      notEqual: 'لا يساوي',
      contains: 'يحتوي',
      notContains: 'لا يحتوي',
      startsWith: 'يبدأ بـ',
      endsWith: 'ينتهي بـ',
      blank: 'فارغ',
      notBlank: 'غير فارغ',
      empty: 'اختر واحداً',
      andCondition: 'و',
      orCondition: 'أو',
      searchOoo: 'بحث...',
      selectAll: 'تحديد الكل',
      blanks: 'فراغات',
      noMatches: 'لا توجد نتائج',
    },
  };
}
