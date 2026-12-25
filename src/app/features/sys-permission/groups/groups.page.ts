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
import { PermissionGroup } from '@core/models/groups.models';
import { GroupsApiService } from '@core/services/groups.service';
import { UpsertGroupComponent } from './upsert-group/upsert-group.component';

function statusBadgeRenderer(params: ICellRendererParams<PermissionGroup, boolean>): HTMLElement {
  const badge = document.createElement('span');
  const active = Boolean(params.value);
  badge.className = `badge ${active ? 'text-bg-success' : 'text-bg-danger'}`;
  badge.textContent = active ? 'نشطة' : 'موقوفة';
  return badge;
}

function typeBadgeRenderer(params: ICellRendererParams<PermissionGroup, boolean>): HTMLElement {
  const badge = document.createElement('span');
  const isSystem = Boolean(params.value);
  badge.className = `badge ${isSystem ? 'text-bg-primary' : 'text-bg-secondary'}`;
  badge.textContent = isSystem ? 'نظام' : 'مخصصة';
  return badge;
}

function formatDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toISOString().slice(0, 10);
}

@Component({
  selector: 'app-groups-page',
  standalone: true,
  imports: [AgGridAngular, FormsModule, UpsertGroupComponent],
  templateUrl: './groups.page.html',
  styleUrl: './groups.page.scss',
})
export class GroupsPage implements OnInit {
  private readonly groupsApi = inject(GroupsApiService);
  private readonly notify = inject(NotificationService);
  private readonly cdr = inject(ChangeDetectorRef);

  private allGroups: PermissionGroup[] = [];
  protected groups: PermissionGroup[] = [];
  protected search = '';
  protected loading = false;

  // Upsert modal state
  protected upsertOpen = false;
  protected selectedGroup: PermissionGroup | null = null;

  // Delete confirmation modal state
  protected toDelete: PermissionGroup | null = null;

  protected readonly columnDefs: ColDef<PermissionGroup>[] = [
    { field: 'name', headerName: 'اسم المجموعة', flex: 1.2, minWidth: 160 },
    {
      field: 'code',
      headerName: 'الرمز',
      flex: 1,
      minWidth: 150,
      cellClass: 'font-monospace',
    },
    {
      field: 'description',
      headerName: 'الوصف',
      flex: 1.5,
      minWidth: 180,
      valueFormatter: (p) => (p.value?.trim() ? p.value : '—'),
    },
    {
      field: 'isSystem',
      headerName: 'النوع',
      width: 110,
      flex: 0,
      cellRenderer: typeBadgeRenderer,
      cellStyle: { display: 'flex', alignItems: 'center' },
    },
    {
      field: 'isActive',
      headerName: 'الحالة',
      width: 110,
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
      width: 90,
      flex: 0,
      sortable: false,
      filter: false,
      cellStyle: { display: 'flex', alignItems: 'center', justifyContent: 'center' },
      cellRenderer: (params: ICellRendererParams<PermissionGroup>) => {
        const group = params.data;
        const wrap = document.createElement('div');
        wrap.className = 'basalt-row-actions d-flex align-items-center gap-1';
        if (!group) return wrap;

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-icon text-danger';
        delBtn.disabled = group.isSystem;
        delBtn.title = group.isSystem ? 'مجموعة نظام لا يمكن حذفها' : 'حذف';
        delBtn.setAttribute('aria-label', `حذف ${group.name}`);
        delBtn.innerHTML = '<i class="bi bi-trash"></i>';
        if (!group.isSystem) {
          delBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toDelete = group;
            this.cdr.detectChanges();
          });
        }

        wrap.append(delBtn);
        return wrap;
      },
    },
  ];

  protected readonly gridOptions: GridOptions<PermissionGroup> =
    createBasaltGridOptions<PermissionGroup>({
      domLayout: 'normal',
      paginationPageSize: 20,
      paginationPageSizeSelector: [20, 50, 100],
    });

  ngOnInit(): void {
    this.loadGroups();
  }

  protected loadGroups(): void {
    this.loading = true;
    this.groupsApi.list().subscribe({
      next: (data) => {
        this.allGroups = data;
        this.applySearch();
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  protected applySearch(): void {
    const term = this.search.trim().toLowerCase();
    if (!term) {
      this.groups = [...this.allGroups];
      return;
    }
    this.groups = this.allGroups.filter(
      (g) =>
        g.name.toLowerCase().includes(term) ||
        g.code.toLowerCase().includes(term) ||
        (g.description ?? '').toLowerCase().includes(term),
    );
  }

  protected onRowDoubleClicked(event: RowDoubleClickedEvent<PermissionGroup>): void {
    if (event.data) {
      this.openEdit(event.data);
    }
  }

  protected openAdd(): void {
    this.selectedGroup = null;
    this.upsertOpen = true;
    this.cdr.detectChanges();
  }

  protected openEdit(group: PermissionGroup): void {
    this.selectedGroup = group;
    this.upsertOpen = true;
    this.cdr.detectChanges();
  }

  protected onUpsertSaved(): void {
    this.upsertOpen = false;
    this.selectedGroup = null;
    this.loadGroups();
  }

  protected onUpsertClosed(): void {
    this.upsertOpen = false;
    this.selectedGroup = null;
    this.cdr.detectChanges();
  }

  protected confirmDelete(): void {
    if (!this.toDelete) return;
    const target = this.toDelete;
    this.groupsApi.remove(target.id).subscribe({
      next: () => {
        this.toDelete = null;
        this.notify.success(`تم حذف المجموعة "${target.name}" بنجاح.`);
        this.loadGroups();
      },
      error: () => {
        this.toDelete = null;
        this.cdr.detectChanges();
      },
    });
  }

  @HostListener('document:keydown.escape')
  protected closeModals(): void {
    this.toDelete = null;
  }
}
