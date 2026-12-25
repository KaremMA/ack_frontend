import { Component, computed, DestroyRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { AgGridAngular } from 'ag-grid-angular';
import { type ColDef, type GridOptions, type ICellRendererParams } from 'ag-grid-community';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { catchError, EMPTY, Subject, switchMap, tap, timer } from 'rxjs';
import { AppConfigService } from '@core/services/app-config.service';
import { appDialogOptions } from '@shared/dialog/app-dialog-options';
import { basaltGridOptions } from '@shared/grid/basalt-grid';
import { actionsCell, badgeCell, personCell, stackedText } from '@shared/grid/grid-cells';
import { formatPrice } from '@shared/utils/price';
import { AssignOrders, AssignOrdersData } from './assign-orders/assign-orders.component';
import { FilterOrders, FilterOrdersData } from './filter-orders/filter-orders.component';
import { OrderDrawer } from './order-drawer/order-drawer.component';
import { OrderFilters, OrdersPage, OrderStats, OrderSummary, OrderTab } from './order.models';
import {
  canAssign,
  countOrders,
  emptyFilters,
  ordersQuery,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  STATUS_META,
  STATUSES,
} from './order.utils';
import { OrdersService } from './orders.service';

type Cell = ICellRendererParams<OrderSummary>;
const PAGE_SIZE = 20;
const SEARCH_DELAY = 300;
const CENTER = { display: 'flex', alignItems: 'center' };
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'short', timeStyle: 'short' });

@Component({
  selector: 'app-orders-page',
  standalone: false,
  templateUrl: './orders.page.html',
})
export class OrdersPageComponent implements OnInit {
  private readonly api = inject(OrdersService);
  private readonly config = inject(AppConfigService);
  private readonly dialogs = inject(DialogService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly drawer = viewChild.required(OrderDrawer);
  private readonly grid = viewChild(AgGridAngular);
  private readonly requests = new Subject<number>();
  private dialogRef: DynamicDialogRef<FilterOrders> | DynamicDialogRef<AssignOrders> | null = null;

  protected readonly result = signal<OrdersPage>({ rows: [], total: 0, totalPages: 0 });
  protected readonly stats = signal<OrderStats>({ total: 0, unassigned: 0, byStatus: {} });
  protected readonly tab = signal<OrderTab>('all');
  protected readonly search = signal('');
  protected readonly filters = signal<OrderFilters>(emptyFilters());
  protected readonly page = signal(1);
  protected readonly failed = signal(false);
  protected readonly selected = signal<OrderSummary[]>([]);

  protected readonly count = countOrders;
  protected readonly filterCount = computed(
    () => Object.values(this.filters()).filter(Boolean).length,
  );
  protected readonly tabs = computed(() => {
    const { total, unassigned, byStatus } = this.stats();
    return [
      { id: 'all' as OrderTab, label: 'الكل', icon: 'bi-collection', tone: 'secondary', count: total },
      {
        id: 'unassigned' as OrderTab,
        label: 'غير مسندة',
        icon: 'bi-person-plus',
        tone: 'danger',
        count: unassigned,
      },
      ...STATUSES.map((status) => ({
        id: status as OrderTab,
        ...STATUS_META[status],
        count: byStatus[status] ?? 0,
      })),
    ];
  });

  protected readonly columnDefs: ColDef<OrderSummary>[] = [
    {
      headerName: 'الطلبية',
      width: 145,
      cellStyle: CENTER,
      cellRenderer: ({ data }: Cell) =>
        data ? stackedText(`#${data.id}`, dateFormat.format(new Date(data.createdAt))) : '',
    },
    {
      headerName: 'المستلم',
      flex: 1.2,
      minWidth: 155,
      cellStyle: CENTER,
      cellRenderer: ({ data }: Cell) =>
        data ? stackedText(data.recipientName, `${data.city ?? '—'} · ${data.recipientPhone}`) : '',
    },
    {
      headerName: 'الأصناف',
      flex: 1,
      minWidth: 120,
      cellStyle: CENTER,
      cellRenderer: ({ data }: Cell) =>
        data ? stackedText(data.firstItem ?? '—', `عدد القطع: ${data.itemCount}`) : '',
    },
    {
      headerName: 'الإجمالي',
      width: 145,
      cellStyle: CENTER,
      cellRenderer: ({ data }: Cell) =>
        data
          ? stackedText(
              formatPrice(data.totalAmount),
              `${PAYMENT_METHODS[data.paymentMethod]}، ${PAYMENT_STATUSES[data.paymentStatus].label}`,
            )
          : '',
    },
    {
      headerName: 'الوكيل',
      flex: 1.2,
      minWidth: 170,
      cellStyle: CENTER,
      cellRenderer: ({ data }: Cell) => {
        if (!data?.agent) {
          return data && canAssign(data) ? badgeCell('غير مسندة', 'danger') : '—';
        }
        const { name, phone, avatarUrl } = data.agent;
        return personCell(name, phone ?? '', this.config.mediaUrl(avatarUrl));
      },
    },
    {
      headerName: 'الحالة',
      width: 125,
      cellStyle: CENTER,
      cellRenderer: ({ data }: Cell) =>
        data ? badgeCell(STATUS_META[data.status].label, STATUS_META[data.status].tone) : '',
    },
    {
      headerName: 'إجراءات',
      width: 100,
      cellStyle: CENTER,
      cellRenderer: ({ data }: Cell) =>
        data
          ? actionsCell([
              { icon: 'bi-eye', label: `عرض الطلبية ${data.id}`, run: () => this.drawer().open(data.id) },
              ...(canAssign(data)
                ? [
                    {
                      icon: 'bi-person-plus',
                      label: data.agent ? 'تغيير الوكيل' : 'إسناد إلى وكيل',
                      run: () => this.openAssign([data]),
                    },
                  ]
                : []),
            ])
          : '',
    },
  ];

  /** الصفحات والفلترة من الخادم، فالترتيب داخل الجدول وحده سيكون مضللًا. */
  protected readonly gridOptions: GridOptions<OrderSummary> = basaltGridOptions<OrderSummary>({
    rowHeight: 64,
    pagination: false,
    getRowId: ({ data }) => String(data.id),
    defaultColDef: { sortable: false, filter: false },
    rowSelection: {
      mode: 'multiRow',
      isRowSelectable: ({ data }) => !!data && canAssign(data),
      hideDisabledCheckboxes: true,
    },
    onSelectionChanged: ({ api }) => this.selected.set(api.getSelectedRows()),
    onRowDoubleClicked: ({ data }) => data && this.drawer().open(data.id),
    localeText: { noRowsToShow: 'لا توجد طلبيات مطابقة' },
  });

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.dialogRef?.close());
    const agentId = this.route.snapshot.queryParamMap.get('agent');
    if (agentId && /^\d+$/.test(agentId)) {
      this.filters.update((filters) => ({ ...filters, agentId }));
    }

    this.requests
      .pipe(
        switchMap((delay) => timer(delay)),
        switchMap(() =>
          this.api
            .list({
              ...ordersQuery(this.tab(), this.search(), this.filters()),
              page: this.page(),
              limit: PAGE_SIZE,
            })
            .pipe(
              tap((result) => this.show(result)),
              catchError(() => {
                this.failed.set(true);
                return EMPTY;
              }),
            ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
    this.reload();
  }

  protected reload(): void {
    this.requests.next(0);
    this.api
      .stats()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (stats) => this.stats.set(stats), error: () => undefined });
  }

  protected chooseTab(tab: OrderTab): void {
    this.tab.set(tab);
    this.goTo(1);
  }

  protected onSearch(value: string): void {
    if (value === this.search()) {
      return;
    }
    this.search.set(value);
    this.goTo(1, SEARCH_DELAY);
  }

  protected goTo(page: number, delay = 0): void {
    this.page.set(page);
    this.grid()?.api?.deselectAll();
    this.requests.next(delay);
  }

  protected clearFilters(): void {
    this.filters.set(emptyFilters());
    this.goTo(1);
  }

  protected openFilters(): void {
    this.dialogRef?.close();
    const ref = this.dialogs.open(
      FilterOrders,
      appDialogOptions<FilterOrdersData>({ width: '40rem', data: { filters: this.filters() } }),
    );
    this.dialogRef = ref;
    ref?.onClose
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((filters: OrderFilters | undefined) => {
        if (filters) {
          this.filters.set(filters);
          this.goTo(1);
        }
      });
  }

  protected openAssign(orders: OrderSummary[]): void {
    this.dialogRef?.close();
    const ref = this.dialogs.open(
      AssignOrders,
      appDialogOptions<AssignOrdersData>({ width: '36rem', data: { orders } }),
    );
    this.dialogRef = ref;
    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((changed: unknown) => {
      if (changed === true) {
        this.grid()?.api?.deselectAll();
        this.reload();
        this.drawer().refresh();
      }
    });
  }

  private show(result: OrdersPage): void {
    this.failed.set(false);
    this.result.set(result);
    // خرجت آخر طلبية من هذه الصفحة بعد تغيير حالتها.
    if (result.totalPages > 0 && this.page() > result.totalPages) {
      this.goTo(result.totalPages);
    }
  }
}
