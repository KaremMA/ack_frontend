import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { ProductsService } from '../products.service';

/** الصورة فوق أيقونة بديلة تظهر عند غيابها أو فشل تحميلها. */
@Component({
  selector: 'app-product-picture',
  standalone: false,
  host: { class: 'prl-pic' },
  template: `
    <i class="bi bi-box-seam" aria-hidden="true"></i>
    @if (src() && !failed()) {
      <img
        class="prl-pic-img"
        [src]="src()"
        [alt]="alt()"
        loading="lazy"
        decoding="async"
        (error)="failed.set(true)"
      />
    }
  `,
})
export class ProductPicture {
  private readonly api = inject(ProductsService);

  readonly url = input.required<string | null>();
  readonly alt = input('');

  protected readonly src = computed(() => this.api.imageSrc(this.url()));
  protected readonly failed = linkedSignal({ source: this.src, computation: () => false });
}
