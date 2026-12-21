import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiClientService, ApiRequestOptions } from '@core/api/api-client.service';
import { AppConfigService } from '@core/services/app-config.service';
import {
  Product,
  ProductCategory,
  ProductCreatePayload,
  ProductImage,
  ProductUpdatePayload,
} from './product.models';

@Injectable({ providedIn: 'root' })
export class ProductsService {
  private readonly api = inject(ApiClientService);
  private readonly config = inject(AppConfigService);

  list(options?: ApiRequestOptions): Observable<Product[]> {
    return this.api
      .get<Product[]>('products/admin', options)
      .pipe(map((result) => result.data ?? []));
  }

  categories(options?: ApiRequestOptions): Observable<ProductCategory[]> {
    return this.api
      .get<ProductCategory[]>('categories/admin', options)
      .pipe(map((result) => result.data ?? []));
  }

  create(payload: ProductCreatePayload): Observable<Product> {
    return this.api
      .post<Product>('products', payload)
      .pipe(map((result) => this.required(result.data)));
  }

  update(
    id: number,
    payload: Partial<ProductUpdatePayload>,
    options?: ApiRequestOptions,
  ): Observable<Product> {
    return this.api
      .patch<Product>(`products/${id}`, payload, options)
      .pipe(map((result) => this.required(result.data)));
  }

  archive(id: number, options?: ApiRequestOptions): Observable<unknown> {
    return this.api.delete(`products/${id}`, options);
  }

  uploadImage(productId: number, file: File): Observable<ProductImage> {
    const body = new FormData();
    body.append('file', file, file.name);
    return this.api
      .post<ProductImage>(`product-images/product/${productId}`, body)
      .pipe(map((result) => this.required(result.data)));
  }

  setPrimaryImage(id: number): Observable<unknown> {
    return this.api.patch(`product-images/${id}/primary`);
  }

  deleteImage(id: number): Observable<unknown> {
    return this.api.delete(`product-images/${id}`);
  }

  imageSrc(url: string | null): string | null {
    const value = url?.trim();
    if (!value) {
      return null;
    }
    if (/^https?:\/\//i.test(value)) {
      return value;
    }
    const origin = this.config.apiBaseUrl.replace(/\/api\/v1\/?$/, '');
    return `${origin}/${value.replace(/^\//, '')}`;
  }

  private required<T>(value: T | null): T {
    if (!value) {
      throw new Error('تعذر قراءة استجابة الخادم');
    }
    return value;
  }
}
