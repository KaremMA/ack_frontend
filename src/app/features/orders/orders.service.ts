import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiClientService } from '@core/api/api-client.service';
import {
  AssignableAgent,
  City,
  OrderDetails,
  OrdersPage,
  OrderStats,
  OrderStatus,
  OrderSummary,
} from './order.models';

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly api = inject(ApiClientService);

  list(query: Record<string, string | number | undefined>): Observable<OrdersPage> {
    return this.api.get<OrderSummary[]>('orders/admin', { query }).pipe(
      map(({ data, meta }) => ({
        rows: data ?? [],
        total: meta?.total ?? 0,
        totalPages: meta?.totalPages ?? 0,
      })),
    );
  }

  stats(): Observable<OrderStats> {
    return this.api
      .get<OrderStats>('orders/admin/stats', { skipLoading: true })
      .pipe(map((result) => result.data ?? { total: 0, unassigned: 0, byStatus: {} }));
  }

  get(id: number): Observable<OrderDetails> {
    return this.api
      .get<OrderDetails>(`orders/admin/${id}`, { skipLoading: true })
      .pipe(map((result) => this.required(result.data)));
  }

  changeStatus(
    id: number,
    expectedStatus: OrderStatus,
    status: OrderStatus,
    note?: string,
  ): Observable<OrderDetails> {
    return this.api
      .post<OrderDetails>(`orders/admin/${id}/status`, { expectedStatus, status, note })
      .pipe(map((result) => this.required(result.data)));
  }

  assign(orderIds: number[], agentId: number | null): Observable<unknown> {
    return this.api.post('orders/admin/assign', { orderIds, agentId });
  }

  agents(): Observable<AssignableAgent[]> {
    return this.api
      .get<AssignableAgent[]>('orders/admin/agents')
      .pipe(map((result) => result.data ?? []));
  }

  cities(): Observable<City[]> {
    return this.api.get<City[]>('cities').pipe(map((result) => result.data ?? []));
  }

  private required(order: OrderDetails | null): OrderDetails {
    if (!order) {
      throw new Error('تعذر قراءة بيانات الطلبية');
    }
    return order;
  }
}
