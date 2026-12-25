import {
  AssignableAgent,
  OrderDetails,
  OrderFilters,
  OrderItem,
  OrderStatus,
  OrderStore,
  OrderSummary,
  OrderTab,
} from './order.models';

const S = OrderStatus;

export const STATUS_META: Record<OrderStatus, { label: string; icon: string; tone: string }> = {
  [S.Pending]: { label: 'جديدة', icon: 'bi-inbox', tone: 'warning' },
  [S.Confirmed]: { label: 'مؤكدة', icon: 'bi-check2', tone: 'info' },
  [S.Processing]: { label: 'قيد التجهيز', icon: 'bi-box-seam', tone: 'info' },
  [S.Ready]: { label: 'جاهزة', icon: 'bi-bag-check', tone: 'primary' },
  [S.OutForDelivery]: { label: 'خرجت للتوصيل', icon: 'bi-truck', tone: 'primary' },
  [S.Delivered]: { label: 'تم التسليم', icon: 'bi-check-circle', tone: 'success' },
  [S.Cancelled]: { label: 'ملغاة', icon: 'bi-x-circle', tone: 'danger' },
};

export const STATUSES: readonly OrderStatus[] = [0, 1, 2, 3, 4, 5, 6];
export const PAYMENT_METHODS = ['نقدًا', 'بطاقة', 'تحويل مصرفي'];
export const PAYMENT_STATUSES = [
  { label: 'غير مدفوعة', tone: 'warning' },
  { label: 'مدفوعة', tone: 'success' },
  { label: 'فشل الدفع', tone: 'danger' },
  { label: 'مُعادة', tone: 'secondary' },
];

export const NEXT_STEP: Partial<Record<OrderStatus, { to: OrderStatus; label: string; icon: string }>> = {
  [S.Pending]: { to: S.Confirmed, label: 'تأكيد الطلبية', icon: 'bi-check2' },
  [S.Confirmed]: { to: S.Processing, label: 'بدء التجهيز', icon: 'bi-box-seam' },
  [S.Processing]: { to: S.Ready, label: 'أصبحت جاهزة', icon: 'bi-bag-check' },
  [S.Ready]: { to: S.OutForDelivery, label: 'خرجت للتوصيل', icon: 'bi-truck' },
  [S.OutForDelivery]: { to: S.Delivered, label: 'تم التسليم', icon: 'bi-check-circle' },
};

export function canAssign(order: Pick<OrderSummary, 'status'>): boolean {
  return order.status >= S.Confirmed && order.status <= S.Ready;
}

export function canCancel(order: Pick<OrderSummary, 'status'>): boolean {
  return order.status < S.Delivered;
}

export function emptyFilters(): OrderFilters {
  return { agentId: '', cityId: '', paymentMethod: '', paymentStatus: '', from: '', to: '' };
}

export function ordersQuery(
  tab: OrderTab,
  search: string,
  filters: OrderFilters,
): Record<string, string | number | undefined> {
  return {
    status: typeof tab === 'number' ? tab : undefined,
    assignment: tab === 'unassigned' ? tab : undefined,
    search: search.trim() || undefined,
    agentId: filters.agentId || undefined,
    cityId: filters.cityId || undefined,
    paymentMethod: filters.paymentMethod || undefined,
    paymentStatus: filters.paymentStatus || undefined,
    from: dayStart(filters.from),
    before: dayStart(filters.to, 1),
  };
}

/** بداية اليوم بتوقيت جهاز المستخدم، حتى تطابق النتائج التاريخ الذي يراه. */
function dayStart(date: string, addDays = 0): string | undefined {
  if (!date) {
    return undefined;
  }
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day + addDays).toISOString();
}

/** وكلاء مدينة التوصيل أولًا، ثم الأقل انشغالًا. */
export function rankAgents(
  agents: readonly AssignableAgent[],
  cityId: number | null,
): AssignableAgent[] {
  const near = (agent: AssignableAgent) => Number(cityId !== null && agent.cityId === cityId);
  return [...agents].sort(
    (a, b) =>
      near(b) - near(a) || a.openOrders - b.openOrders || a.name.localeCompare(b.name, 'ar'),
  );
}

export function itemsByStore(
  order: Pick<OrderDetails, 'items'>,
): { store: OrderStore; items: OrderItem[] }[] {
  const groups = new Map<number, { store: OrderStore; items: OrderItem[] }>();
  for (const item of order.items) {
    const group = groups.get(item.store.id) ?? { store: item.store, items: [] };
    group.items.push(item);
    groups.set(item.store.id, group);
  }
  return [...groups.values()];
}

/** طلبية واحدة، طلبيتان، 3 طلبيات، 11 طلبية. `oblique` لما يأتي بعد حرف جر أو مضاف. */
export function countOrders(count: number, oblique = false): string {
  if (count === 0) return 'لا طلبيات';
  if (count === 1) return 'طلبية واحدة';
  if (count === 2) return oblique ? 'طلبيتين' : 'طلبيتان';
  const rest = count % 100;
  return rest >= 3 && rest <= 10 ? `${count} طلبيات` : `${count} طلبية`;
}
