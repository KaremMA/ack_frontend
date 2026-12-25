import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiClientService } from '@core/api/api-client.service';
import {
  GroupPermissionMatrixRow,
  PermissionGroupOption,
  UpdateGroupPermissionsPayload,
} from '../models/permissions.models';

@Injectable({ providedIn: 'root' })
export class PermissionsApiService {
  private readonly api = inject(ApiClientService);

  listGroups(): Observable<PermissionGroupOption[]> {
    return this.api
      .get<PermissionGroupOption[]>('permission-groups')
      .pipe(map((res) => res.data ?? []));
  }

  getGroupMatrix(groupId: number): Observable<GroupPermissionMatrixRow[]> {
    return this.api
      .get<GroupPermissionMatrixRow[]>(`permission-groups/${groupId}/permissions`)
      .pipe(map((res) => res.data ?? []));
  }

  saveGroupMatrix(
    groupId: number,
    payload: UpdateGroupPermissionsPayload,
  ): Observable<GroupPermissionMatrixRow[]> {
    return this.api
      .put<GroupPermissionMatrixRow[]>(
        `permission-groups/${groupId}/permissions`,
        payload,
        { skipErrorToast: true },
      )
      .pipe(map((res) => res.data ?? []));
  }
}
