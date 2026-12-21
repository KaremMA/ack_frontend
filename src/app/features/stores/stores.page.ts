import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type ColDef, type GridOptions, type ICellRendererParams } from 'ag-grid-community';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { basaltGridOptions } from '@shared/grid/basalt-grid';
import { appDialogOptions } from '@shared/dialog/app-dialog-options';
import { AppConfigService } from '@core/services/app-config.service';
import { FilterStores } from './filter-stores/filter-stores.component';
import { UpsertStore } from './upsert-store/upsert-store.component';
import { defaultStoreListFilters, Store, StoreListFilters } from './store.models';
import { StoresService } from './stores.service';

interface StoresGridContext {
  logoSrc: (logoUrl: string | null) => string | null;
  edit: (store: Store) => void;
}

function storeCell(params: ICellRendererParams<Store, string, StoresGridContext>): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'store-cell';

  const logoUrl = params.data?.logoUrl ?? null;
  const src = params.context.logoSrc(logoUrl);
  if (src) {
    const image = document.createElement('img');
    image.className = 'store-logo';
    image.src = src;
    image.alt = '';
    image.addEventListener('error', () => {
      image.replaceWith(fallbackLogo());
    });
    wrap.append(image);
  } else {
    wrap.append(fallbackLogo());
  }

  const name = document.createElement('span');
  name.className = 'store-name';
  name.textContent = params.data?.name ?? '';
  wrap.append(name);
  return wrap;
}

function fallbackLogo(): HTMLElement {
  const fallback = document.createElement('span');
  fallback.className = 'store-logo-fallback';
  fallback.setAttribute('aria-hidden', 'true');
  fallback.innerHTML = '<i class="bi bi-shop"></i>';
  return fallback;
}

function productCountCell(params: ICellRendererParams<Store, number>): HTMLElement {
  const count = document.createElement('strong');
  count.className = 'store-product-count';
  count.textContent = String(params.data?.productCount ?? 0);
  return count;
}

function statusBadge(params: ICellRendererParams<Store, boolean>): HTMLElement {
  const badge = document.createElement('span');
  const active = params.data?.isActive ?? false;
  badge.className = `badge ${active ? 'text-bg-success' : 'text-bg-secondary'}`;
  badge.textContent = active ? 'نشط' : 'غير نشط';
  return badge;
}

function rowActions(params: ICellRendererParams<Store, unknown, StoresGridContext>): HTMLElement {
  const actions = document.createElement('div');
  actions.className = 'basalt-row-actions';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn btn-icon';
  button.setAttribute('aria-label', 'تعديل');
  button.innerHTML = '<i class="bi bi-pencil"></i>';
  button.addEventListener('click', () => {
    if (params.data) {
      params.context.edit(params.data);
    }
  });
  actions.append(button);
  return actions;
}

@Component({
  selector: 'app-stores-page',
  standalone: false,
  templateUrl: './stores.page.html',
  styleUrl: './stores.page.scss',
})
export class StoresPage implements OnInit {
  private readonly storesApi = inject(StoresService);
  private readonly config = inject(AppConfigService);
  private readonly dialogs = inject(DialogService);
  private readonly destroyRef = inject(DestroyRef);
  private editorRef: DynamicDialogRef<UpsertStore> | null = null;
  private filterRef: DynamicDialogRef | null = null;

  protected readonly stores = signal<Store[]>([]);
  protected readonly search = signal('');
  protected readonly filters = signal<StoreListFilters>(defaultStoreListFilters());
  protected readonly loading = signal(true);

  protected readonly stats = computed(() => {
    const rows = this.stores();
    return {
      total: rows.length,
      active: rows.filter((store) => store.isActive).length,
      inactive: rows.filter((store) => !store.isActive).length,
      products: rows.reduce((sum, store) => sum + (store.productCount ?? 0), 0),
    };
  });

  protected readonly activeFilterCount = computed(() => {
    const filters = this.filters();
    let count = 0;
    if (filters.cityId != null) {
      count += 1;
    }
    if (filters.activityId != null) {
      count += 1;
    }
    if (filters.status !== 'all') {
      count += 1;
    }
    if (filters.whatsapp !== 'all') {
      count += 1;
    }
    if (filters.withoutProducts) {
      count += 1;
    }
    return count;
  });

  protected readonly filteredStores = computed(() => {
    const query = this.search().trim();
    const filters = this.filters();

    return this.stores().filter((store) => {
      if (query) {
        const haystack = [
          store.name,
          store.phone ?? '',
          store.phoneSecondary ?? '',
          store.whatsappPhone ?? '',
          store.city?.name ?? '',
          store.activity?.name ?? '',
        ].join(' ');
        if (!haystack.includes(query)) {
          return false;
        }
      }

      if (filters.cityId != null && store.cityId !== filters.cityId) {
        return false;
      }

      if (filters.activityId != null && store.activityId !== filters.activityId) {
        return false;
      }

      if (filters.status === 'active' && !store.isActive) {
        return false;
      }
      if (filters.status === 'inactive' && store.isActive) {
        return false;
      }

      const hasWhatsapp = Boolean(store.whatsappPhone?.trim());
      if (filters.whatsapp === 'yes' && !hasWhatsapp) {
        return false;
      }
      if (filters.whatsapp === 'no' && hasWhatsapp) {
        return false;
      }

      if (filters.withoutProducts && (store.productCount ?? 0) > 0) {
        return false;
      }

      return true;
    });
  });

  protected readonly columnDefs: ColDef<Store>[] = [
    {
      field: 'name',
      headerName: 'المتجر',
      flex: 1.4,
      minWidth: 220,
      cellRenderer: storeCell,
      cellStyle: { display: 'flex', alignItems: 'center' },
    },
    {
      headerName: 'المدينة',
      flex: 1,
      minWidth: 120,
      valueGetter: (params) => params.data?.city?.name ?? '—',
    },
    {
      headerName: 'النشاط',
      flex: 1,
      minWidth: 140,
      valueGetter: (params) => params.data?.activity?.name ?? '—',
    },
    {
      field: 'phone',
      headerName: 'الهاتف',
      width: 140,
      flex: 0,
    },
    {
      field: 'whatsappPhone',
      headerName: 'واتساب',
      width: 140,
      flex: 0,
    },
    {
      headerName: 'الأصناف',
      width: 110,
      flex: 0,
      sortable: true,
      valueGetter: (params) => params.data?.productCount ?? 0,
      cellRenderer: productCountCell,
      cellStyle: { display: 'flex', alignItems: 'center', justifyContent: 'center' },
    },
    {
      field: 'isActive',
      headerName: 'الحالة',
      width: 120,
      flex: 0,
      cellRenderer: statusBadge,
      cellStyle: { display: 'flex', alignItems: 'center' },
    },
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

  protected readonly gridOptions: GridOptions<Store> = basaltGridOptions<Store>({
    rowHeight: 64,
    context: {
      logoSrc: (logoUrl: string | null) => this.logoSrc(logoUrl),
      edit: (store: Store) => this.openEdit(store),
    } satisfies StoresGridContext,
    localeText: {
      noRowsToShow: 'لا توجد متاجر',
    },
  });

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => {
      this.editorRef?.close();
      this.filterRef?.close();
    });
    this.reload();
  }

  protected openFilters(): void {
    this.filterRef?.close();
    const ref = this.dialogs.open(
      FilterStores,
      appDialogOptions<{ filters: StoreListFilters }>({
        width: '36rem',
        data: { filters: this.filters() },
      }),
    );
    this.filterRef = ref;
    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((result: unknown) => {
      this.filterRef = null;
      if (this.isStoreListFilters(result)) {
        this.filters.set(result);
      }
    });
  }

  protected openCreate(): void {
    this.openEditor(null);
  }

  protected openEdit(store: Store): void {
    this.openEditor(store);
  }

  private openEditor(store: Store | null): void {
    this.editorRef?.close();
    const ref = this.dialogs.open(
      UpsertStore,
      appDialogOptions<{ store: Store | null }>({
        width: '48rem',
        data: { store },
      }),
    );
    this.editorRef = ref;
    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((saved) => {
      this.editorRef = null;
      if (saved) {
        this.reload();
      }
    });
  }

  protected reload(): void {
    this.loading.set(true);
    this.storesApi.list().subscribe({
      next: (stores) => {
        this.stores.set(stores);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  private isStoreListFilters(value: unknown): value is StoreListFilters {
    if (!value || typeof value !== 'object') {
      return false;
    }
    const candidate = value as StoreListFilters;
    return (
      (candidate.cityId === null || typeof candidate.cityId === 'number') &&
      (candidate.activityId === null || typeof candidate.activityId === 'number') &&
      (candidate.status === 'all' || candidate.status === 'active' || candidate.status === 'inactive') &&
      (candidate.whatsapp === 'all' || candidate.whatsapp === 'yes' || candidate.whatsapp === 'no') &&
      typeof candidate.withoutProducts === 'boolean'
    );
  }

  private logoSrc(logoUrl: string | null): string | null {
    const value = logoUrl?.trim();
    if (!value) {
      return null;
    }
    if (/^https?:\/\//i.test(value) || value.startsWith('/')) {
      return value;
    }
    const origin = this.config.apiBaseUrl.replace(/\/api\/v1\/?$/, '');
    return `${origin}/${value.replace(/^\//, '')}`;
  }
}
