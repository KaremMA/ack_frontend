import { Component, computed, input, output } from '@angular/core';
import { Product, ProductActionEvent } from '../product.models';
import { primaryImage, toneClass } from '../product.utils';

@Component({
  selector: 'app-product-table',
  standalone: false,
  templateUrl: './product-table.component.html',
  host: { class: 'prl-table-wrap d-block', 'data-basalt-no-fade': '' },
})
export class ProductTable {
  readonly products = input.required<Product[]>();
  readonly selected = input.required<ReadonlySet<number>>();
  readonly freshId = input<number | null>(null);
  readonly action = output<ProductActionEvent>();
  readonly selectedChange = output<Set<number>>();

  protected readonly image = primaryImage;
  protected readonly tone = toneClass;

  protected readonly checkedCount = computed(
    () => this.products().filter((product) => this.selected().has(product.id)).length,
  );
  protected readonly allChecked = computed(
    () => this.checkedCount() > 0 && this.checkedCount() === this.products().length,
  );

  protected toggle(product: Product): void {
    const next = new Set(this.selected());
    if (!next.delete(product.id)) {
      next.add(product.id);
    }
    this.selectedChange.emit(next);
  }

  protected toggleAll(): void {
    const next = new Set(this.selected());
    const check = !this.allChecked();
    for (const product of this.products()) {
      if (check) {
        next.add(product.id);
      } else {
        next.delete(product.id);
      }
    }
    this.selectedChange.emit(next);
  }

  protected onRowClick(event: MouseEvent, product: Product): void {
    if (!(event.target as Element).closest('.dropdown, .prl-col-check')) {
      this.action.emit({ action: 'view', product });
    }
  }
}
