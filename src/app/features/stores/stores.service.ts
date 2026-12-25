import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiClientService } from '@core/api/api-client.service';
import { Store, StoreActivity, StoreCity, StorePayload } from './store.models';

@Injectable({ providedIn: 'root' })
export class StoresService {
  private readonly api = inject(ApiClientService);

  list(search?: string): Observable<Store[]> {
    return this.api
      .get<Store[]>('stores', { query: { search } })
      .pipe(map((result) => result.data ?? []));
  }

  cities(): Observable<StoreCity[]> {
    return this.api.get<StoreCity[]>('cities').pipe(map((result) => result.data ?? []));
  }

  activities(): Observable<StoreActivity[]> {
    return this.api
      .get<StoreActivity[]>('commercial-activities')
      .pipe(map((result) => result.data ?? []));
  }

  uploadLogo(file: Blob): Observable<string> {
    const body = new FormData();
    body.append('file', file, 'logo.png');
    return this.api
      .post<{ logoUrl: string }>('stores/logo', body)
      .pipe(map((result) => result.data?.logoUrl ?? ''));
  }

  create(payload: StorePayload): Observable<Store> {
    return this.api.post<Store>('stores', payload).pipe(map((result) => this.requireStore(result.data)));
  }

  update(id: number, payload: StorePayload): Observable<Store> {
    return this.api
      .patch<Store>(`stores/${id}`, payload)
      .pipe(map((result) => this.requireStore(result.data)));
  }

  private requireStore(store: Store | null): Store {
    if (!store) {
      throw new Error('تعذر قراءة بيانات المتجر');
    }
    return store;
  }
}
