import { Component, computed, ElementRef, input, OnDestroy, output, signal, viewChild } from '@angular/core';
import { offcanvas } from '@shared/utils/offcanvas';
import { Product } from '../product.models';
import { discountPercent, formatPrice, hasDiscount, primaryImage, toneClass } from '../product.utils';

@Component({
  selector: 'app-product-quick-view',
  standalone: false,
  templateUrl: './product-quick-view.component.html',
})
export class ProductQuickView implements OnDestroy {
  /** النتائج الحالية بترتيبها، وعليها يعمل السابق والتالي. */
  readonly products = input.required<Product[]>();
  readonly edit = output<Product>();

  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');
  private readonly productId = signal<number | null>(null);
  private opener: HTMLElement | null = null;

  protected readonly index = computed(() =>
    this.products().findIndex((product) => product.id === this.productId()),
  );
  protected readonly product = computed<Product | null>(() => this.products()[this.index()] ?? null);
  protected readonly image = primaryImage;
  protected readonly tone = toneClass;
  protected readonly onSale = hasDiscount;
  protected readonly percent = discountPercent;

  open(product: Product, opener: HTMLElement | null): void {
    this.opener = opener;
    this.productId.set(product.id);
    offcanvas(this.panel().nativeElement)?.show();
  }

  ngOnDestroy(): void {
    offcanvas(this.panel().nativeElement)?.dispose();
  }

  protected step(change: number): void {
    const products = this.products();
    if (this.index() < 0 || products.length < 2) {
      return;
    }
    const next = (this.index() + change + products.length) % products.length;
    this.productId.set(products[next].id);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      this.step(event.key === 'ArrowUp' ? -1 : 1);
    }
  }

  protected onShown(): void {
    this.title().nativeElement.focus();
  }

  protected onHidden(): void {
    const active = document.activeElement;
    if (!active || active === document.body || this.panel().nativeElement.contains(active)) {
      this.opener?.focus({ preventScroll: true });
    }
    this.opener = null;
  }

  protected startEdit(product: Product): void {
    this.opener = null;
    offcanvas(this.panel().nativeElement)?.hide();
    this.edit.emit(product);
  }

  protected saving(product: Product): string {
    return formatPrice(Number(product.price) - Number(product.discountPrice));
  }
}
