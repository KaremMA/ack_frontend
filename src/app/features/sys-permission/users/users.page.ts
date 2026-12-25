import { ChangeDetectorRef, Component, HostListener, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AgGridAngular } from 'ag-grid-angular';
import type {
  ColDef,
  GridOptions,
  ICellRendererParams,
  RowDoubleClickedEvent,
} from 'ag-grid-community';
import { NotificationService } from '@core/services/notification.service';
import { createBasaltGridOptions } from '@shared/utils/basalt-grid.config';
import { PermissionGroupSummary, SystemUser } from '../../../core/models/users.models';
import { UsersApiService } from '../../../core/services/users.service';
import { UpsertUserComponent } from './upsert-user/upsert-user.component';

function statusBadgeRenderer(params: ICellRendererParams<SystemUser, boolean>): HTMLElement {
  const badge = document.createElement('span');
  const active = Boolean(params.value);
  badge.className = `badge ${active ? 'text-bg-success' : 'text-bg-danger'}`;
  badge.textContent = active ? 'نشط' : 'موقوف';
  return badge;
}

function formatDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toISOString().slice(0, 10);
}

@Component({
  selector: 'app-users-page',
  standalone: true,
  imports: [AgGridAngular, FormsModule, UpsertUserComponent],
  templateUrl: './users.page.html',
  styleUrl: './users.page.scss',
})
export class UsersPage implements OnInit {
  private readonly usersApi = inject(UsersApiService);
  private readonly notify = inject(NotificationService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected users: SystemUser[] = [];
  protected groups: PermissionGroupSummary[] = [];
  protected search = '';
  protected loading = false;

  // Upsert modal state
  protected upsertOpen = false;
  protected selectedUser: SystemUser | null = null;

  // Delete confirmation modal state
  protected toDelete: SystemUser | null = null;

  // One-time temporary password modal state
  protected tempPasswordInfo: { username: string; password: string; copied: boolean } | null = null;

  protected readonly columnDefs: ColDef<SystemUser>[] = [
    { field: 'username', headerName: 'اسم المستخدم', flex: 1, minWidth: 140 },
    {
      headerName: 'الاسم الكامل',
      flex: 1.3,
      minWidth: 170,
      valueGetter: (p) =>
        [p.data?.firstName, p.data?.lastName].filter(Boolean).join(' ') || '—',
    },
    {
      headerName: 'مجموعة الصلاحيات',
      flex: 1.1,
      minWidth: 150,
      valueGetter: (p) => p.data?.group?.name ?? '—',
    },
    {
      field: 'isActive',
      headerName: 'الحالة',
      width: 115,
      flex: 0,
      cellRenderer: statusBadgeRenderer,
      cellStyle: { display: 'flex', alignItems: 'center' },
    },
    {
      field: 'createdAt',
      headerName: 'تاريخ الإنشاء',
      width: 135,
      flex: 0,
      valueFormatter: (p) => formatDate(p.value),
    },
    {
      headerName: 'إجراءات',
      width: 105,
      flex: 0,
      sortable: false,
      filter: false,
      cellStyle: { display: 'flex', alignItems: 'center' },
      cellRenderer: (params: ICellRendererParams<SystemUser>) => {
        const user = params.data;
        const wrap = document.createElement('div');
        wrap.className = 'basalt-row-actions d-flex align-items-center gap-1';
        if (!user) return wrap;

        const keyBtn = document.createElement('button');
        keyBtn.type = 'button';
        keyBtn.className = 'btn btn-icon';
        keyBtn.title = 'إعادة تعيين كلمة المرور';
        keyBtn.setAttribute('aria-label', `إعادة تعيين كلمة مرور ${user.username}`);
        keyBtn.innerHTML = '<i class="bi bi-key"></i>';
        keyBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.resetPassword(user);
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-icon text-danger';
        delBtn.title = 'حذف';
        delBtn.setAttribute('aria-label', `حذف ${user.username}`);
        delBtn.innerHTML = '<i class="bi bi-trash"></i>';
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.toDelete = user;
          this.cdr.detectChanges();
        });

        wrap.append(keyBtn, delBtn);
        return wrap;
      },
    },
  ];

  protected readonly gridOptions: GridOptions<SystemUser> = createBasaltGridOptions<SystemUser>({
    domLayout: 'normal',
    paginationPageSize: 20,
    paginationPageSizeSelector: [20, 50, 100],
  });

  ngOnInit(): void {
    this.loadUsers();
    this.loadGroups();
  }

  protected loadUsers(): void {
    this.loading = true;
    const term = this.search.trim();
    this.usersApi.list(term || undefined).subscribe({
      next: (data) => {
        this.users = data;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  private loadGroups(): void {
    this.usersApi.listPermissionGroups().subscribe({
      next: (data) => {
        this.groups = data.filter((g) => g.isActive);
        this.cdr.detectChanges();
      },
      error: () => {
        this.groups = [];
        this.cdr.detectChanges();
      },
    });
  }

  protected onRowDoubleClicked(event: RowDoubleClickedEvent<SystemUser>): void {
    if (event.data) {
      this.openEdit(event.data);
    }
  }

  protected openAdd(): void {
    this.selectedUser = null;
    this.upsertOpen = true;
    this.cdr.detectChanges();
  }

  protected openEdit(user: SystemUser): void {
    this.selectedUser = user;
    this.upsertOpen = true;
    this.cdr.detectChanges();
  }

  protected onUpsertSaved(): void {
    this.upsertOpen = false;
    this.selectedUser = null;
    this.loadUsers();
  }

  protected onUpsertClosed(): void {
    this.upsertOpen = false;
    this.selectedUser = null;
    this.cdr.detectChanges();
  }

  protected confirmDelete(): void {
    if (!this.toDelete) return;
    const target = this.toDelete;
    this.usersApi.remove(target.id).subscribe({
      next: () => {
        this.toDelete = null;
        this.notify.success(`تم حذف المستخدم "${target.username}" بنجاح.`);
        this.loadUsers();
      },
      error: () => {
        this.toDelete = null;
        this.cdr.detectChanges();
      },
    });
  }

  protected resetPassword(user: SystemUser): void {
    this.usersApi.resetPassword(user.id).subscribe({
      next: (res) => {
        this.tempPasswordInfo = {
          username: user.username,
          password: res.temporaryPassword,
          copied: false,
        };
        this.cdr.detectChanges();
      },
      error: () => this.cdr.detectChanges(),
    });
  }

  protected copyTempPassword(): void {
    if (!this.tempPasswordInfo) return;
    navigator.clipboard?.writeText(this.tempPasswordInfo.password).then(() => {
      if (this.tempPasswordInfo) {
        this.tempPasswordInfo.copied = true;
        this.cdr.detectChanges();
      }
    });
  }

  @HostListener('document:keydown.escape')
  protected closeModals(): void {
    this.toDelete = null;
    this.tempPasswordInfo = null;
  }
}
