import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiClientService } from '@core/api/api-client.service';
import {
  CreateSystemUserPayload,
  PermissionGroupSummary,
  ResetPasswordResult,
  SystemUser,
  UpdateSystemUserPayload,
} from '../models/users.models';

@Injectable({ providedIn: 'root' })
export class UsersApiService {
  private readonly api = inject(ApiClientService);

  list(search?: string): Observable<SystemUser[]> {
    return this.api
      .get<SystemUser[]>('users', { query: search ? { search } : undefined })
      .pipe(map((res) => res.data ?? []));
  }

  listPermissionGroups(): Observable<PermissionGroupSummary[]> {
    return this.api
      .get<PermissionGroupSummary[]>('permission-groups')
      .pipe(map((res) => res.data ?? []));
  }

  create(payload: CreateSystemUserPayload): Observable<SystemUser> {
    return this.api
      .post<SystemUser>('users', payload, { skipErrorToast: true })
      .pipe(map((res) => res.data as SystemUser));
  }

  update(id: number, payload: UpdateSystemUserPayload): Observable<SystemUser> {
    return this.api
      .patch<SystemUser>(`users/${id}`, payload, { skipErrorToast: true })
      .pipe(map((res) => res.data as SystemUser));
  }

  remove(id: number): Observable<null> {
    return this.api.delete<null>(`users/${id}`).pipe(map(() => null));
  }

  resetPassword(id: number): Observable<ResetPasswordResult> {
    return this.api
      .post<ResetPasswordResult>(`users/${id}/reset-password`, {})
      .pipe(map((res) => res.data as ResetPasswordResult));
  }
}
