import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { NotificationService } from '@core/services/notification.service';
import { DialogHeading } from '@shared/components/dialog-heading/dialog-heading';
import { PersonAvatar } from '@shared/components/person-avatar/person-avatar.component';
import { AssignableAgent, OrderSummary } from '../order.models';
import { countOrders, rankAgents } from '../order.utils';
import { OrdersService } from '../orders.service';

export interface AssignOrdersData {
  orders: OrderSummary[];
}

/** يُغلق بالقيمة true عند تغيير الإسناد. */
@Component({
  selector: 'app-assign-orders',
  standalone: true,
  imports: [DialogHeading, PersonAvatar],
  templateUrl: './assign-orders.component.html',
})
export class AssignOrders implements OnInit {
  private readonly api = inject(OrdersService);
  private readonly notifications = inject(NotificationService);
  protected readonly ref = inject(DynamicDialogRef);
  protected readonly orders =
    inject<DynamicDialogConfig<AssignOrdersData>>(DynamicDialogConfig).data!.orders;

  private readonly agents = signal<AssignableAgent[]>([]);
  protected readonly state = signal<'loading' | 'ready' | 'failed'>('loading');
  protected readonly saving = signal(false);
  protected readonly search = signal('');
  protected readonly chosen = signal<number | null>(
    this.orders.length === 1 ? (this.orders[0].agent?.id ?? null) : null,
  );

  protected readonly count = countOrders;
  /** المدينة المشتركة فقط؛ مع مدن مختلفة لا أولوية لمدينة. */
  protected readonly cityId = this.orders.every((order) => order.cityId === this.orders[0].cityId)
    ? this.orders[0].cityId
    : null;
  protected readonly hasAgent = this.orders.some((order) => order.agent);
  protected readonly title =
    this.orders.length === 1
      ? `إسناد الطلبية #${this.orders[0].id}`
      : `إسناد ${countOrders(this.orders.length, true)}`;
  protected readonly subtitle = this.cityId
    ? `مدينة التوصيل: ${this.orders[0].city}. وكلاؤها أولًا.`
    : 'الوكلاء الأقل انشغالًا أولًا.';

  protected readonly visible = computed(() => {
    const query = this.search().trim();
    return rankAgents(this.agents(), this.cityId).filter((agent) =>
      `${agent.name} ${agent.phone ?? ''} ${agent.cityName ?? ''}`.includes(query),
    );
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.state.set('loading');
    this.api.agents().subscribe({
      next: (agents) => {
        this.agents.set(agents);
        this.state.set('ready');
      },
      error: () => this.state.set('failed'),
    });
  }

  protected save(agentId: number | null): void {
    if (this.saving()) {
      return;
    }
    this.saving.set(true);
    this.api
      .assign(
        this.orders.map((order) => order.id),
        agentId,
      )
      .subscribe({
        next: () => {
          const name = this.agents().find((agent) => agent.id === agentId)?.name;
          this.notifications.success(name ? `تم الإسناد إلى ${name}` : 'أُلغي الإسناد');
          this.ref.close(true);
        },
        error: () => this.saving.set(false),
      });
  }
}
