import { Component, computed, input } from '@angular/core';
import { Product } from '../product.models';
import { discountPercent, formatPrice, hasDiscount } from '../product.utils';

@Component({
  selector: 'app-product-price',
  standalone: false,
  host: { style: 'display: contents' },
  template: `
    @if (sale()) {
      <span class="prl-sale">{{ current() }}</span>
      <s class="prl-was"><span class="visually-hidden">بدلًا من </span>{{ original() }}</s>
      <span class="prl-off" dir="ltr">-{{ percent() }}%</span>
    } @else {
      <span>{{ original() }}</span>
    }
  `,
})
export class ProductPrice {
  readonly product = input.required<Product>();

  protected readonly sale = computed(() => hasDiscount(this.product()));
  protected readonly current = computed(() => formatPrice(this.product().discountPrice ?? 0));
  protected readonly original = computed(() => formatPrice(this.product().price));
  protected readonly percent = computed(() => discountPercent(this.product()));
}
