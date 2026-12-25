import { Component, computed, DestroyRef, inject, OnInit, signal, Type } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { type ColDef, type GridOptions, type ICellRendererParams } from 'ag-grid-community';
import { DialogService, DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { AppConfigService } from '@core/services/app-config.service';
import { NotificationService } from '@core/services/notification.service';
import { ConfirmDialog, ConfirmDialogData } from '@shared/components/confirm-dialog/confirm-dialog';
import { appDialogOptions } from '@shared/dialog/app-dialog-options';
import { basaltGridOptions } from '@shared/grid/basalt-grid';
import { actionsCell, badgeCell, personCell } from '@shared/grid/grid-cells';
import { Agent, agentName } from './agent.models';
import { AgentsService } from './agents.service';
import { AgentPassword, AgentPasswordData } from './agent-password/agent-password.component';
import { UpsertAgent, UpsertAgentData } from './upsert-agent/upsert-agent.component';

type Cell = ICellRendererParams<Agent>;
const CENTER = { display: 'flex', alignItems: 'center' };

@Component({
  selector: 'app-agents-page',
  standalone: false,
  templateUrl: './agents.page.html',
})
export class AgentsPage implements OnInit {
  private readonly api = inject(AgentsService);
  private readonly config = inject(AppConfigService);
  private readonly dialogs = inject(DialogService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private dialogRef: DynamicDialogRef<unknown> | null = null;

  protected readonly agents = signal<Agent[]>([]);
  protected readonly search = signal('');
  protected readonly status = signal<'all' | 'active' | 'inactive'>('all');
  protected readonly failed = signal(false);

  protected readonly stats = computed(() => {
    const agents = this.agents();
    return {
      total: agents.length,
      active: agents.filter((agent) => agent.isActive).length,
      open: agents.reduce((sum, agent) => sum + agent.openOrders, 0),
      delivered: agents.reduce((sum, agent) => sum + agent.deliveredOrders, 0),
    };
  });

  protected readonly rows = computed(() => {
    const query = this.search().trim().toLowerCase();
    const status = this.status();
    return this.agents().filter((agent) => {
      if (status !== 'all' && agent.isActive !== (status === 'active')) {
        return false;
      }
      return [agentName(agent), agent.username, agent.phone, agent.whatsappPhone, agent.cityName]
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  });

  protected readonly columnDefs: ColDef<Agent>[] = [
    {
      headerName: 'الوكيل',
      flex: 1.5,
      minWidth: 200,
      cellStyle: CENTER,
      valueGetter: ({ data }) => (data ? agentName(data) : ''),
      cellRenderer: ({ data }: Cell) =>
        data
          ? personCell(agentName(data), data.username, this.config.mediaUrl(data.avatarUrl))
          : '',
    },
    { field: 'phone', headerName: 'الهاتف', width: 130, cellStyle: CENTER },
    {
      headerName: 'المدينة',
      flex: 1,
      minWidth: 110,
      cellStyle: CENTER,
      valueGetter: ({ data }) => data?.cityName ?? '—',
    },
    { field: 'openOrders', headerName: 'مفتوحة', width: 120, cellStyle: CENTER },
    { field: 'deliveredOrders', headerName: 'تم تسليمها', width: 130, cellStyle: CENTER },
    {
      field: 'isActive',
      headerName: 'الحالة',
      width: 100,
      filter: false,
      cellStyle: CENTER,
      cellRenderer: ({ data }: Cell) =>
        badgeCell(data?.isActive ? 'نشط' : 'غير نشط', data?.isActive ? 'success' : 'secondary'),
    },
    {
      headerName: 'إجراءات',
      width: 190,
      sortable: false,
      filter: false,
      cellStyle: CENTER,
      cellRenderer: ({ data }: Cell) =>
        data
          ? actionsCell([
              { icon: 'bi-bag-check', label: 'عرض طلبياته', run: () => this.showOrders(data) },
              { icon: 'bi-pencil', label: 'تعديل', run: () => this.openEditor(data) },
              { icon: 'bi-key', label: 'كلمة مرور جديدة', run: () => this.resetPassword(data) },
              { icon: 'bi-archive', label: 'أرشفة', run: () => this.archive(data) },
            ])
          : '',
    },
  ];

  protected readonly gridOptions: GridOptions<Agent> = basaltGridOptions<Agent>({
    rowHeight: 64,
    getRowId: ({ data }) => String(data.id),
    localeText: { noRowsToShow: 'لا يوجد وكلاء' },
  });

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.dialogRef?.close());
    this.reload();
  }

  protected reload(): void {
    this.failed.set(false);
    this.api
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (agents) => this.agents.set(agents),
        error: () => this.failed.set(true),
      });
  }

  protected setStatus(event: Event): void {
    this.status.set((event.target as HTMLSelectElement).value as 'all' | 'active' | 'inactive');
  }

  protected openEditor(agent: Agent | null): void {
    this.open<UpsertAgentData>(UpsertAgent, { width: '48rem', data: { agent } }, () =>
      this.reload(),
    );
  }

  private showOrders(agent: Agent): void {
    void this.router.navigate(['/orders'], { queryParams: { agent: agent.id } });
  }

  private resetPassword(agent: Agent): void {
    this.confirm(
      {
        title: 'كلمة مرور جديدة',
        message: `ستتوقف كلمة مرور «${agentName(agent)}» الحالية ويخرج من التطبيق. هل تريد المتابعة؟`,
        confirmLabel: 'إنشاء كلمة مرور',
        icon: 'bi bi-key',
      },
      () =>
        this.api.resetPassword(agent.id).subscribe({
          next: (password) =>
            this.open<AgentPasswordData>(AgentPassword, {
              width: '30rem',
              data: { name: agentName(agent), username: agent.username, password },
            }),
          error: () => undefined,
        }),
    );
  }

  private archive(agent: Agent): void {
    this.confirm(
      {
        title: 'أرشفة الوكيل',
        message: `لن يستطيع «${agentName(agent)}» الدخول، ويبقى اسمه في طلبياته السابقة. هل تريد المتابعة؟`,
        confirmLabel: 'أرشفة',
        icon: 'bi bi-archive',
      },
      () =>
        this.api.archive(agent.id).subscribe({
          next: () => {
            this.notifications.success('تمت أرشفة الوكيل');
            this.reload();
          },
          error: () => undefined,
        }),
    );
  }

  private confirm(data: ConfirmDialogData, accepted: () => void): void {
    this.open<ConfirmDialogData>(ConfirmDialog, { width: '30rem', data }, accepted);
  }

  /** `done` يُستدعى فقط عندما يُغلق الحوار بالقيمة true. */
  private open<D>(component: Type<unknown>, options: DynamicDialogConfig<D>, done?: () => void): void {
    this.dialogRef?.close();
    const ref = this.dialogs.open(component, appDialogOptions<D>(options));
    this.dialogRef = ref;
    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((result: unknown) => {
      if (this.dialogRef === ref) {
        this.dialogRef = null;
      }
      if (result === true) {
        done?.();
      }
    });
  }
}
