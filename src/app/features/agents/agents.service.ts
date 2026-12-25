import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiClientService } from '@core/api/api-client.service';
import { Agent, AgentPayload, City } from './agent.models';

@Injectable({ providedIn: 'root' })
export class AgentsService {
  private readonly api = inject(ApiClientService);

  list(): Observable<Agent[]> {
    return this.api.get<Agent[]>('agents').pipe(map((result) => result.data ?? []));
  }

  cities(): Observable<City[]> {
    return this.api.get<City[]>('cities').pipe(map((result) => result.data ?? []));
  }

  create(payload: AgentPayload): Observable<unknown> {
    return this.api.post<Agent>('agents', payload);
  }

  update(id: number, payload: AgentPayload): Observable<unknown> {
    return this.api.patch<Agent>(`agents/${id}`, payload);
  }

  archive(id: number): Observable<unknown> {
    return this.api.delete<null>(`agents/${id}`);
  }

  resetPassword(id: number): Observable<string> {
    return this.api
      .post<{ temporaryPassword: string }>(`agents/${id}/reset-password`)
      .pipe(map((result) => result.data?.temporaryPassword ?? ''));
  }

  uploadAvatar(file: Blob): Observable<string> {
    const body = new FormData();
    body.append('file', file, 'avatar.png');
    return this.api
      .post<{ avatarUrl: string }>('agents/avatar', body)
      .pipe(map((result) => result.data?.avatarUrl ?? ''));
  }
}
