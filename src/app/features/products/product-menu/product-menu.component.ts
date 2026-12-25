import { Component, input, output } from '@angular/core';
import { Product, ProductAction } from '../product.models';

@Component({
  selector: 'app-product-menu',
  standalone: false,
  host: { class: 'dropdown' },
  template: `
    <button
      type="button"
      class="btn btn-icon prl-menu-btn"
      data-bs-toggle="dropdown"
      data-bs-popper-config='{"strategy":"fixed"}'
      aria-expanded="false"
      [attr.aria-label]="'إجراءات ' + product().name"
    >
      <i class="bi bi-three-dots" aria-hidden="true"></i>
    </button>
    <ul class="dropdown-menu" [class.dropdown-menu-end]="alignEnd()">
      @if (withView()) {
        <li>
          <button type="button" class="dropdown-item" (click)="action.emit('view')">
            <i class="bi bi-layout-sidebar-inset-reverse" aria-hidden="true"></i>معاينة سريعة
          </button>
        </li>
      }
      <li>
        <button type="button" class="dropdown-item" (click)="action.emit('edit')">
          <i class="bi bi-pencil" aria-hidden="true"></i>تعديل
        </button>
      </li>
      <li>
        <button type="button" class="dropdown-item" (click)="action.emit('copy')">
          <i class="bi bi-copy" aria-hidden="true"></i>نسخ
        </button>
      </li>
      <li>
        <button type="button" class="dropdown-item" (click)="action.emit('archive')">
          <i class="bi bi-archive" aria-hidden="true"></i>أرشفة
        </button>
      </li>
    </ul>
  `,
})
export class ProductMenu {
  readonly product = input.required<Product>();
  readonly withView = input(false);
  readonly alignEnd = input(false);
  readonly action = output<ProductAction>();
}
