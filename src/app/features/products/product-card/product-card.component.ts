import { Component, computed, input, output } from '@angular/core';
import { Product, ProductAction } from '../product.models';
import { primaryImage } from '../product.utils';

@Component({
  selector: 'app-product-card',
  standalone: false,
  templateUrl: './product-card.component.html',
  host: { class: 'prl-card', '(click)': 'onClick($event)' },
})
export class ProductCard {
  readonly product = input.required<Product>();
  readonly action = output<ProductAction>();

  protected readonly image = computed(() => primaryImage(this.product()));

  protected onClick(event: MouseEvent): void {
    if (!(event.target as Element).closest('.dropdown')) {
      this.action.emit('view');
    }
  }
}
