import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { catchError, forkJoin, from, map, mergeMap, Observable, of, toArray } from 'rxjs';
import { ApiRequestOptions } from '@core/api/api-client.service';
import { NotificationService } from '@core/services/notification.service';
import { StorageService } from '@core/services/storage.service';
import {
  ConfirmDialog,
  ConfirmDialogData,
} from '@shared/components/confirm-dialog/confirm-dialog';
import { appDialogOptions } from '@shared/dialog/app-dialog-options';
import {
  FacetKey,
  FacetOption,
  FacetOptions,
  Product,
  ProductActionEvent,
  ProductCategory,
  ProductFilters,
  ProductLayout,
  ProductSort,
} from './product.models';
import {
  countBy,
  countProducts,
  emptyFilters,
  FACET_KEYS,
  filterProducts,
  FIXED_FACETS,
  formatPrice,
  priceRange,
  productsCsv,
  sortProducts,
} from './product.utils';
import { ProductQuickView } from './product-quick-view/product-quick-view.component';
import { ProductsService } from './products.service';
import { UpsertProduct, UpsertProductData } from './upsert-product/upsert-product.component';

const PAGE_SIZE = 12;
const LAYOUT_KEY = 'products_layout';
/** أقل عرض للكتالوج يتسع للجدول، مطابق لحد القالب في _products.scss. */
const TABLE_MIN_WIDTH = 760;
const QUIET: ApiRequestOptions = { skipLoading: true, skipErrorToast: true };

interface AppliedFilter {
  id: string;
  label: string;
  remove: () => void;
}

@Component({
  selector: 'app-products-page',
  standalone: false,
  templateUrl: './products.page.html',
})
export class ProductsPage implements OnInit {
  private readonly api = inject(ProductsService);
  private readonly dialogs = inject(DialogService);
  private readonly notifications = inject(NotificationService);
  private readonly storage = inject(StorageService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  private readonly catalog = viewChild.required<ElementRef<HTMLElement>>('catalog');
  private readonly quickView = viewChild.required(ProductQuickView);
  private dialogRef: DynamicDialogRef<UpsertProduct> | DynamicDialogRef<ConfirmDialog> | null = null;

  protected readonly products = signal<Product[]>([]);
  protected readonly categories = signal<ProductCategory[]>([]);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly working = signal(false);

  protected readonly query = signal('');
  protected readonly filters = signal<ProductFilters>(emptyFilters());
  protected readonly sort = signal<ProductSort>('default');
  protected readonly shown = signal(PAGE_SIZE);
  protected readonly layout = signal<ProductLayout>(
    this.storage.get<ProductLayout>(LAYOUT_KEY) === 'table' ? 'table' : 'cards',
  );
  protected readonly freshId = signal<number | null>(null);
  private readonly narrow = signal(false);
  protected readonly selected = signal<ReadonlySet<number>>(new Set());

  protected readonly skeletons = Array.from({ length: 8 }, (_, index) => index);
  protected readonly sorts: { value: ProductSort; label: string }[] = [
    { value: 'default', label: 'الترتيب الافتراضي' },
    { value: 'newest', label: 'الأحدث أولًا' },
    { value: 'oldest', label: 'الأقدم أولًا' },
    { value: 'price-asc', label: 'السعر من الأقل إلى الأعلى' },
    { value: 'price-desc', label: 'السعر من الأعلى إلى الأقل' },
    { value: 'name', label: 'الاسم أبجديًا' },
    { value: 'featured', label: 'المميز أولًا' },
  ];

  protected readonly tableShown = computed(() => this.layout() === 'table' && !this.narrow());

  protected readonly results = computed(() =>
    sortProducts(filterProducts(this.products(), this.query(), this.filters()), this.sort()),
  );
  protected readonly visible = computed(() => this.results().slice(0, this.shown()));

  protected readonly options = computed<FacetOptions>(() => {
    const labels: Record<FacetKey, readonly { value: string; label: string }[]> = {
      ...FIXED_FACETS,
      category: this.categories().map(({ id, name }) => ({ value: String(id), label: name })),
      store: this.storeLabels(),
    };
    const build = (key: FacetKey): FacetOption[] => {
      const counts = countBy(filterProducts(this.products(), this.query(), this.filters(), key), key);
      return labels[key].map((option) => ({ ...option, count: counts.get(option.value) ?? 0 }));
    };
    return Object.fromEntries(FACET_KEYS.map((key) => [key, build(key)])) as FacetOptions;
  });

  protected readonly allCount = computed(() =>
    this.options().category.reduce((sum, option) => sum + option.count, 0),
  );

  /** التبويب يعكس الفلتر الجانبي؛ عدة تصنيفات تترك التبويبات بلا تحديد. */
  protected readonly activeTab = computed(() => {
    const chosen = this.filters().facets.category;
    return chosen.length > 1 ? null : (chosen[0] ?? '');
  });

  protected readonly applied = computed<AppliedFilter[]>(() => {
    const filters = this.filters();
    const items: AppliedFilter[] = FACET_KEYS.flatMap((key) =>
      filters.facets[key].map((value) => ({
        id: `${key}-${value}`,
        label: this.options()[key].find((option) => option.value === value)?.label ?? value,
        remove: () => this.removeFacet(key, value),
      })),
    );
    const { min, max } = priceRange(filters);
    if (min !== null || max !== null) {
      const label =
        max === null
          ? `من ${formatPrice(min ?? 0)}`
          : min === null
            ? `حتى ${formatPrice(max)}`
            : `${formatPrice(min)} إلى ${formatPrice(max)}`;
      items.push({
        id: 'price',
        label,
        remove: () => this.setFilters({ ...this.filters(), min: '', max: '' }),
      });
    }
    return items;
  });

  /** يشمل سعرًا غير صالح حتى يبقى «مسح الكل» متاحًا لإزالته. */
  protected readonly activeCount = computed(() => {
    const { facets, min, max } = this.filters();
    const chosen = FACET_KEYS.reduce((sum, key) => sum + facets[key].length, 0);
    return chosen + (min.trim() || max.trim() ? 1 : 0);
  });

  protected readonly summary = computed(() => {
    const total = this.products().length;
    const found = this.results().length;
    return found === total
      ? `عرض ${countProducts(total, true)}`
      : `${found} من ${countProducts(total, true)}`;
  });

  protected readonly shownText = computed(
    () => `تم عرض ${this.visible().length} من ${countProducts(this.results().length, true)}`,
  );

  /** ما أخفته الفلاتر لا تشمله الإجراءات الجماعية. */
  protected readonly selectedProducts = computed(() =>
    this.results().filter((product) => this.selected().has(product.id)),
  );

  protected readonly moveTargets = computed(() => {
    const storeIds = [...new Set(this.selectedProducts().map((product) => product.storeId))];
    return this.categories().map((category) => ({
      category,
      allowed: storeIds.every((id) => category.storeIds.includes(id)),
    }));
  });

  protected readonly emptySelection: ReadonlySet<number> = new Set();
  protected readonly count = countProducts;

  constructor() {
    afterNextRender(() => {
      const observer = new ResizeObserver(([entry]) =>
        this.narrow.set(entry.contentRect.width < TABLE_MIN_WIDTH),
      );
      observer.observe(this.catalog().nativeElement);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
    this.destroyRef.onDestroy(() => this.dialogRef?.close());
  }

  ngOnInit(): void {
    this.load();
  }

  /** التحميل الأول: هيكل مؤقت ثم المحتوى أو رسالة الخطأ. */
  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.fetch(QUIET).subscribe({
      next: () => this.loading.set(false),
      error: () => {
        this.loading.set(false);
        this.failed.set(true);
      },
    });
  }

  /** تحديث في الخلفية يُبقي القائمة ظاهرة، ورسالة الفشل من معترض الأخطاء. */
  protected refresh(announce = false): void {
    this.fetch().subscribe({
      next: () => {
        if (announce) {
          this.notifications.success('تم تحديث البيانات');
        }
      },
      error: () => undefined,
    });
  }

  private fetch(options?: ApiRequestOptions): Observable<void> {
    return forkJoin({
      products: this.api.list(options),
      categories: this.api.categories(options),
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      map(({ products, categories }) => {
        this.products.set(products);
        this.categories.set(categories);
      }),
    );
  }

  protected setQuery(value: string): void {
    this.query.set(value);
    this.shown.set(PAGE_SIZE);
  }

  protected setFilters(filters: ProductFilters): void {
    this.filters.set(filters);
    this.shown.set(PAGE_SIZE);
  }

  protected setSort(value: string): void {
    this.sort.set(value as ProductSort);
    this.shown.set(PAGE_SIZE);
  }

  protected setLayout(layout: ProductLayout): void {
    this.layout.set(layout);
    this.storage.set(LAYOUT_KEY, layout);
  }

  protected chooseTab(categoryId: string): void {
    const filters = this.filters();
    this.setFilters({
      ...filters,
      facets: { ...filters.facets, category: categoryId ? [categoryId] : [] },
    });
  }

  protected clearFilters(): void {
    this.setFilters(emptyFilters());
  }

  protected clearAll(): void {
    this.query.set('');
    this.clearFilters();
  }

  /** ينقل التركيز إلى أول منتج جديد حتى يكمل مستخدم لوحة المفاتيح من مكانه. */
  protected loadMore(): void {
    const firstNew = this.visible().length;
    this.shown.update((shown) => shown + PAGE_SIZE);
    afterNextRender(
      () => {
        const names = this.catalog().nativeElement.querySelectorAll<HTMLElement>(
          '.prl-card-link, .prl-prod-name',
        );
        names[firstNew]?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  protected onAction({ action, product }: ProductActionEvent): void {
    switch (action) {
      case 'view':
        this.quickView().open(product, this.currentOpener());
        break;
      case 'edit':
      case 'copy':
        this.openEditor(action, product);
        break;
      case 'archive':
        this.confirmArchive([product]);
        break;
    }
  }

  protected openEditor(mode: UpsertProductData['mode'], product: Product | null = null): void {
    const opener = this.currentOpener();
    this.dialogRef?.close();
    const ref = this.dialogs.open(
      UpsertProduct,
      appDialogOptions<UpsertProductData>({
        width: '50rem',
        data: { mode, product, categories: this.categories() },
      }),
    );
    this.dialogRef = ref;
    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((result: unknown) => {
      this.dialogRef = null;
      opener?.focus({ preventScroll: true });
      // false تعني إلغاء بلا تغيير؛ الإغلاق من الرأس قد يسبقه حفظ جزئي.
      if (result === false) {
        return;
      }
      this.freshId.set(typeof result === 'number' && mode !== 'edit' ? result : null);
      this.refresh();
    });
  }

  protected archiveSelected(): void {
    this.confirmArchive(this.selectedProducts());
  }

  protected moveSelected(category: ProductCategory): void {
    const products = this.selectedProducts().filter((product) => product.categoryId !== category.id);
    if (!products.length) {
      this.notifications.info(`المنتجات المحددة موجودة في «${category.name}»`);
      return;
    }
    this.runEach(
      products,
      (product) => this.api.update(product.id, { categoryId: category.id }, QUIET),
      `نُقل إلى «${category.name}»`,
      'تعذر النقل',
    );
  }

  protected exportCsv(products: Product[]): void {
    if (!products.length) {
      this.notifications.info('لا توجد منتجات للتصدير');
      return;
    }
    const url = URL.createObjectURL(
      new Blob([productsCsv(products)], { type: 'text/csv;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = `products-${new Date().toLocaleDateString('en-CA')}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url));
    this.notifications.success('تم تصدير الملف', countProducts(products.length));
  }

  private confirmArchive(products: Product[]): void {
    const opener = this.currentOpener();
    this.dialogRef?.close();
    const ref = this.dialogs.open(
      ConfirmDialog,
      appDialogOptions<ConfirmDialogData>({
        width: '30rem',
        data: {
          title: products.length === 1 ? 'أرشفة المنتج' : 'أرشفة المنتجات',
          message:
            products.length === 1
              ? `سيختفي «${products[0].name}» من القائمة ومن التطبيق. هل تريد المتابعة؟`
              : `سيختفي ${countProducts(products.length)} من القائمة ومن التطبيق. هل تريد المتابعة؟`,
          confirmLabel: 'أرشفة',
          icon: 'bi bi-archive',
        },
      }),
    );
    this.dialogRef = ref;
    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((confirmed: unknown) => {
      this.dialogRef = null;
      opener?.focus({ preventScroll: true });
      if (confirmed === true) {
        this.runEach(
          products,
          (product) => this.api.archive(product.id, QUIET),
          'تمت الأرشفة',
          'تعذرت الأرشفة',
        );
      }
    });
  }

  /** ينفذ الطلبات ويعرض الناجح والفاشل، ويُبقي الفاشل محددًا لإعادة المحاولة. */
  private runEach(
    products: Product[],
    request: (product: Product) => Observable<unknown>,
    done: string,
    failed: string,
  ): void {
    this.working.set(true);
    from(products)
      .pipe(
        mergeMap(
          (product) =>
            request(product).pipe(
              map(() => ({ product, ok: true })),
              catchError(() => of({ product, ok: false })),
            ),
          4,
        ),
        toArray(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((outcomes) => {
        this.working.set(false);
        const failures = outcomes.filter((item) => !item.ok).map((item) => item.product);
        const succeeded = outcomes.length - failures.length;
        if (succeeded) {
          this.notifications.success(done, countProducts(succeeded));
        }
        if (failures.length) {
          const names = failures.slice(0, 3).map((product) => product.name);
          const rest = failures.length - names.length;
          this.notifications.error(
            `${failed}: ${countProducts(failures.length)}`,
            names.join('، ') + (rest > 0 ? ` و${rest} غيرها` : ''),
          );
        }
        const succeededIds = new Set(outcomes.filter((item) => item.ok).map((item) => item.product.id));
        this.selected.update((ids) => new Set([...ids].filter((id) => !succeededIds.has(id))));
        this.refresh();
      });
  }

  private removeFacet(key: FacetKey, value: string): void {
    const filters = this.filters();
    this.setFilters({
      ...filters,
      facets: { ...filters.facets, [key]: filters.facets[key].filter((item) => item !== value) },
    });
  }

  private readonly storeLabels = computed(() => {
    const names = new Map<string, string>();
    for (const product of this.products()) {
      names.set(String(product.storeId), product.store?.name ?? 'محل غير متاح');
    }
    return [...names]
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label, 'ar'));
  });

  /** عنصر القائمة يختفي بعد الضغط، فيعود التركيز إلى زر القائمة نفسه. */
  private currentOpener(): HTMLElement | null {
    const active = document.activeElement as HTMLElement | null;
    return active?.closest('.dropdown')?.querySelector<HTMLElement>('[data-bs-toggle]') ?? active;
  }
}
