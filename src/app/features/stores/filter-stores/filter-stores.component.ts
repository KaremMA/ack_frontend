import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { DialogHeading } from '@shared/components/dialog-heading/dialog-heading';
import {
  defaultStoreListFilters,
  StoreActivity,
  StoreCity,
  StoreListFilters,
} from '../store.models';
import { StoresService } from '../stores.service';

export interface FilterStoresDialogData {
  filters: StoreListFilters;
}

@Component({
  selector: 'app-filter-stores',
  standalone: true,
  imports: [ReactiveFormsModule, DialogHeading],
  templateUrl: './filter-stores.component.html',
  styleUrl: './filter-stores.component.scss',
})
export class FilterStores implements OnInit {
  private readonly storesApi = inject(StoresService);
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(DynamicDialogRef<StoreListFilters | false>);
  private readonly dialogConfig = inject(DynamicDialogConfig<FilterStoresDialogData>);

  protected readonly cities = signal<StoreCity[]>([]);
  protected readonly activities = signal<StoreActivity[]>([]);

  protected readonly form = this.fb.nonNullable.group({
    cityId: [''],
    activityId: [''],
    status: ['all' as StoreListFilters['status']],
    whatsapp: ['all' as StoreListFilters['whatsapp']],
    withoutProducts: [false],
  });

  ngOnInit(): void {
    const initial = this.dialogConfig.data?.filters ?? defaultStoreListFilters();
    this.patchForm(initial);

    this.storesApi.cities().subscribe({
      next: (cities) => this.cities.set(cities),
    });
    this.storesApi.activities().subscribe({
      next: (activities) => this.activities.set(activities),
    });
  }

  protected closeForm(): void {
    this.dialogRef.close(false);
  }

  protected resetForm(): void {
    this.patchForm(defaultStoreListFilters());
  }

  protected apply(): void {
    const raw = this.form.getRawValue();
    const cityId = raw.cityId.trim();
    const activityId = raw.activityId.trim();
    this.dialogRef.close({
      cityId: cityId ? Number(cityId) : null,
      activityId: activityId ? Number(activityId) : null,
      status: raw.status,
      whatsapp: raw.whatsapp,
      withoutProducts: raw.withoutProducts,
    } satisfies StoreListFilters);
  }

  private patchForm(filters: StoreListFilters): void {
    this.form.patchValue({
      cityId: filters.cityId == null ? '' : String(filters.cityId),
      activityId: filters.activityId == null ? '' : String(filters.activityId),
      status: filters.status,
      whatsapp: filters.whatsapp,
      withoutProducts: filters.withoutProducts,
    });
  }
}