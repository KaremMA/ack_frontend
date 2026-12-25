import { describe, expect, it } from 'vitest';
import { AssignableAgent, OrderDetails, OrderStatus } from './order.models';
import {
  canAssign,
  canCancel,
  countOrders,
  emptyFilters,
  itemsByStore,
  ordersQuery,
  rankAgents,
} from './order.utils';

const agent = (id: number, cityId: number | null, openOrders: number) =>
  ({ id, cityId, openOrders, name: `وكيل ${id}` }) as AssignableAgent;

describe('order utils', () => {
  it('ranks agents of the delivery city first, then the least busy', () => {
    const agents = [agent(1, 2, 0), agent(2, 1, 5), agent(3, 1, 1), agent(4, null, 3)];
    expect(rankAgents(agents, 1).map((item) => item.id)).toEqual([3, 2, 1, 4]);
    expect(rankAgents(agents, null).map((item) => item.id)).toEqual([1, 3, 4, 2]);
  });

  it('keeps status zero in the query and covers the whole last day', () => {
    const query = ordersQuery(OrderStatus.Pending, ' ', {
      ...emptyFilters(),
      from: '2026-12-01',
      to: '2026-12-01',
    });
    expect(query['status']).toBe(0);
    expect(query['search']).toBeUndefined();
    expect(Date.parse(String(query['before'])) - Date.parse(String(query['from']))).toBe(86_400_000);
    expect(ordersQuery('unassigned', '', emptyFilters())['assignment']).toBe('unassigned');
  });

  it('allows assignment between confirmation and pickup only', () => {
    const allowed = [0, 1, 2, 3, 4, 5, 6].filter((status) => canAssign({ status }));
    expect(allowed).toEqual([1, 2, 3]);
    expect(canCancel({ status: OrderStatus.OutForDelivery })).toBe(true);
    expect(canCancel({ status: OrderStatus.Delivered })).toBe(false);
  });

  it('groups items by store', () => {
    const items = [1, 2, 1].map((id, index) => ({ id: index, store: { id } }));
    const groups = itemsByStore({ items } as unknown as OrderDetails);
    expect(groups.map((group) => group.items.length)).toEqual([2, 1]);
  });

  it('counts in Arabic', () => {
    expect([1, 2, 3, 11, 103].map((count) => countOrders(count))).toEqual([
      'طلبية واحدة',
      'طلبيتان',
      '3 طلبيات',
      '11 طلبية',
      '103 طلبيات',
    ]);
  });
});
