import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { NotificationService } from '@core/services/notification.service';
import {
  GroupPermissionMatrixRow,
  PermissionGroupOption,
} from '@core/models/permissions.models';
import { PermissionsApiService } from '@core/services/permissions.service';

type PermissionFlagKey =
  | 'allowQuery'
  | 'allowInsert'
  | 'allowUpdate'
  | 'allowDelete'
  | 'allowPrint';

type SupportFlagKey =
  | 'supportsQuery'
  | 'supportsInsert'
  | 'supportsUpdate'
  | 'supportsDelete'
  | 'supportsPrint';

interface PermissionColumnMeta {
  allowKey: PermissionFlagKey;
  supportKey: SupportFlagKey;
  label: string;
}

@Component({
  selector: 'app-group-permissions-page',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './group-permissions.page.html',
  styleUrl: './group-permissions.page.scss',
})
export class GroupPermissionsPage implements OnInit {
  private readonly permissionsApi = inject(PermissionsApiService);
  private readonly notify = inject(NotificationService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected readonly columns: PermissionColumnMeta[] = [
    { allowKey: 'allowQuery', supportKey: 'supportsQuery', label: 'استعلام' },
    { allowKey: 'allowInsert', supportKey: 'supportsInsert', label: 'إضافة' },
    { allowKey: 'allowUpdate', supportKey: 'supportsUpdate', label: 'تعديل' },
    { allowKey: 'allowDelete', supportKey: 'supportsDelete', label: 'حذف' },
    { allowKey: 'allowPrint', supportKey: 'supportsPrint', label: 'طباعة' },
  ];

  protected groups: PermissionGroupOption[] = [];
  protected selectedGroupId: number | null = null;
  protected rows: GroupPermissionMatrixRow[] = [];
  protected search = '';
  protected loadingGroups = false;
  protected loadingMatrix = false;
  protected saving = false;
  protected dirty = false;

  protected get filteredRows(): GroupPermissionMatrixRow[] {
    const term = this.search.trim().toLowerCase();
    if (!term) return this.rows;
    return this.rows.filter(
      (r) =>
        r.name.toLowerCase().includes(term) ||
        r.code.toLowerCase().includes(term) ||
        (r.module ?? '').toLowerCase().includes(term),
    );
  }

  protected get selectedGroup(): PermissionGroupOption | undefined {
    return this.groups.find((g) => g.id === this.selectedGroupId);
  }

  ngOnInit(): void {
    this.loadGroups();
  }

  protected loadGroups(): void {
    this.loadingGroups = true;
    this.permissionsApi.listGroups().subscribe({
      next: (groups) => {
        this.groups = groups;
        this.loadingGroups = false;
        if (this.selectedGroupId === null && groups.length > 0) {
          this.selectedGroupId = groups[0].id;
          this.loadMatrix(groups[0].id);
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.loadingGroups = false;
        this.cdr.detectChanges();
      },
    });
  }

  protected onGroupChange(groupId: number | null): void {
    if (groupId === null) {
      this.rows = [];
      this.dirty = false;
      return;
    }
    this.selectedGroupId = Number(groupId);
    this.loadMatrix(this.selectedGroupId);
  }

  protected loadMatrix(groupId: number): void {
    this.loadingMatrix = true;
    this.dirty = false;
    this.permissionsApi.getGroupMatrix(groupId).subscribe({
      next: (rows) => {
        this.rows = rows.map((r) => ({ ...r }));
        this.loadingMatrix = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.rows = [];
        this.loadingMatrix = false;
        this.cdr.detectChanges();
      },
    });
  }

  protected isRowAllChecked(row: GroupPermissionMatrixRow): boolean {
    const supported = this.columns.filter((c) => row[c.supportKey]);
    if (supported.length === 0) return false;
    return supported.every((c) => row[c.allowKey]);
  }

  protected hasAnySupport(row: GroupPermissionMatrixRow): boolean {
    return this.columns.some((c) => row[c.supportKey]);
  }

  protected toggleRowAll(row: GroupPermissionMatrixRow, checked: boolean): void {
    for (const col of this.columns) {
      if (row[col.supportKey]) {
        row[col.allowKey] = checked;
      }
    }
    this.dirty = true;
  }

  protected setAllPermissions(enabled: boolean): void {
    for (const row of this.filteredRows) {
      this.toggleRowAll(row, enabled);
    }
  }

  protected onFlagToggle(
    row: GroupPermissionMatrixRow,
    col: PermissionColumnMeta,
    checked: boolean,
  ): void {
    if (!row[col.supportKey]) return;
    row[col.allowKey] = checked;
    this.dirty = true;
  }

  protected save(): void {
    if (this.selectedGroupId === null || this.saving) return;
    this.saving = true;

    const payload = {
      permissions: this.rows.map((r) => ({
        systemActionId: r.systemActionId,
        allowQuery: r.supportsQuery ? r.allowQuery : false,
        allowInsert: r.supportsInsert ? r.allowInsert : false,
        allowUpdate: r.supportsUpdate ? r.allowUpdate : false,
        allowDelete: r.supportsDelete ? r.allowDelete : false,
        allowPrint: r.supportsPrint ? r.allowPrint : false,
      })),
    };

    this.permissionsApi.saveGroupMatrix(this.selectedGroupId, payload).subscribe({
      next: (updatedRows) => {
        this.rows = updatedRows.map((r) => ({ ...r }));
        this.saving = false;
        this.dirty = false;
        this.notify.success('تم حفظ صلاحيات المجموعة بنجاح.');
        this.cdr.detectChanges();
      },
      error: (err: unknown) => {
        this.saving = false;
        this.notify.error(this.extractErrorMessage(err, 'تعذر حفظ صلاحيات المجموعة.'));
        this.cdr.detectChanges();
      },
    });
  }

  private extractErrorMessage(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      const body = err.error as { message?: string | string[] } | null;
      if (Array.isArray(body?.message)) return body.message.join('، ');
      if (typeof body?.message === 'string' && body.message.trim()) return body.message;
    }
    return fallback;
  }
}
