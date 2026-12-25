import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiClientService } from '@core/api/api-client.service';
import {
  CreatePermissionGroupPayload,
  PermissionGroup,
  UpdatePermissionGroupPayload,
} from '../models/groups.models';

@Injectable({ providedIn: 'root' })
export class GroupsApiService {
  private readonly api = inject(ApiClientService);

  list(): Observable<PermissionGroup[]> {
    return this.api
      .get<PermissionGroup[]>('permission-groups')
      .pipe(map((res) => res.data ?? []));
  }

  create(payload: CreatePermissionGroupPayload): Observable<PermissionGroup> {
    return this.api
      .post<PermissionGroup>('permission-groups', payload, { skipErrorToast: true })
      .pipe(map((res) => res.data as PermissionGroup));
  }

  update(id: number, payload: UpdatePermissionGroupPayload): Observable<PermissionGroup> {
    return this.api
      .patch<PermissionGroup>(`permission-groups/${id}`, payload, { skipErrorToast: true })
      .pipe(map((res) => res.data as PermissionGroup));
  }

  remove(id: number): Observable<null> {
    return this.api.delete<null>(`permission-groups/${id}`).pipe(map(() => null));
  }
}
