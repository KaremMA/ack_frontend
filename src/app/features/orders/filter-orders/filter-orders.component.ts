import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { DialogHeading } from '@shared/components/dialog-heading/dialog-heading';
import { AssignableAgent, City, OrderFilters } from '../order.models';
import { emptyFilters, PAYMENT_METHODS, PAYMENT_STATUSES } from '../order.utils';
import { OrdersService } from '../orders.service';

export interface FilterOrdersData {
  filters: OrderFilters;
}

@Component({
  selector: 'app-filter-orders',
  standalone: true,
  imports: [ReactiveFormsModule, DialogHeading],
  templateUrl: './filter-orders.component.html',
})
export class FilterOrders implements OnInit {
  private readonly api = inject(OrdersService);
  protected readonly ref = inject(DynamicDialogRef);
  private readonly data = inject<DynamicDialogConfig<FilterOrdersData>>(DynamicDialogConfig).data!;

  protected readonly form = inject(FormBuilder).nonNullable.group({ ...this.data.filters });
  protected readonly agents = signal<AssignableAgent[]>([]);
  protected readonly cities = signal<City[]>([]);
  protected readonly methods = PAYMENT_METHODS;
  protected readonly payments = PAYMENT_STATUSES;
  protected readonly rangeError = signal(false);

  ngOnInit(): void {
    this.api.agents().subscribe({ next: (agents) => this.agents.set(agents), error: () => undefined });
    this.api.cities().subscribe({ next: (cities) => this.cities.set(cities), error: () => undefined });
  }

  protected reset(): void {
    this.form.setValue(emptyFilters());
    this.rangeError.set(false);
  }

  protected apply(): void {
    const filters = this.form.getRawValue();
    const invalid = !!filters.from && !!filters.to && filters.from > filters.to;
    this.rangeError.set(invalid);
    if (!invalid) {
      this.ref.close(filters);
    }
  }
}
