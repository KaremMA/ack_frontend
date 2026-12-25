import { Component, computed, ElementRef, inject, input, OnDestroy, output, signal } from '@angular/core';
import { offcanvas } from '@shared/utils/offcanvas';
import { FacetKey, FacetOptions, ProductFilters } from '../product.models';
import { CURRENCY, emptyFilters, priceRange } from '../product.utils';

const STORES_SHOWN = 6;

const TITLES: { key: FacetKey; title: string }[] = [
  { key: 'category', title: 'التصنيف' },
  { key: 'store', title: 'المحل' },
  { key: 'status', title: 'الحالة' },
  { key: 'availability', title: 'التوفر' },
  { key: 'discount', title: 'التخفيض' },
  { key: 'featured', title: 'التمييز' },
];

/** عمود واحد: ثابت من 1200px، ولوحة جانبية تحت ذلك، بالحالة نفسها. */
@Component({
  selector: 'app-product-filters',
  standalone: false,
  templateUrl: './product-filters.component.html',
  host: { style: 'display: contents' },
})
export class ProductFiltersPanel implements OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly filters = input.required<ProductFilters>();
  readonly options = input.required<FacetOptions>();
  readonly activeCount = input.required<number>();
  readonly filtersChange = output<ProductFilters>();

  protected readonly currency = CURRENCY;
  protected readonly beforePrice = TITLES.slice(0, 2);
  protected readonly afterPrice = TITLES.slice(2);
  protected readonly storesShown = STORES_SHOWN;
  protected readonly moreStores = signal(false);
  protected readonly priceError = computed(() => priceRange(this.filters()).error);

  ngOnDestroy(): void {
    offcanvas(this.host.nativeElement.querySelector('.prl-facets'))?.dispose();
  }

  protected visible(key: FacetKey) {
    const options = this.options()[key];
    return key === 'store' && !this.moreStores() ? options.slice(0, STORES_SHOWN) : options;
  }

  protected isChecked(key: FacetKey, value: string): boolean {
    return this.filters().facets[key].includes(value);
  }

  protected toggle(key: FacetKey, value: string): void {
    const filters = this.filters();
    const current = filters.facets[key];
    const next = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];
    this.filtersChange.emit({ ...filters, facets: { ...filters.facets, [key]: next } });
  }

  protected setPrice(bound: 'min' | 'max', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filtersChange.emit({ ...this.filters(), [bound]: value });
  }

  protected clear(): void {
    this.filtersChange.emit(emptyFilters());
  }
}
