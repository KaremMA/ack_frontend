export enum OrderStatus {
  Pending = 0,
  Confirmed = 1,
  Processing = 2,
  Ready = 3,
  OutForDelivery = 4,
  Delivered = 5,
  Cancelled = 6,
}

export interface Person {
  id: number;
  name: string;
  phone: string | null;
  avatarUrl: string | null;
}

export interface OrderSummary {
  id: number;
  status: OrderStatus;
  paymentMethod: number;
  paymentStatus: number;
  subtotal: string;
  shippingAmount: string;
  totalAmount: string;
  recipientName: string;
  recipientPhone: string;
  city: string;
  cityId: number | null;
  address: string;
  customer: Person | null;
  agent: Person | null;
  assignedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  itemCount: number;
  firstItem: string | null;
}

export interface OrderStore {
  id: number;
  name: string;
  phone: string | null;
  address: string | null;
  city: string | null;
}

export interface OrderItem {
  id: number;
  productName: string;
  productSku: string | null;
  unitPrice: string;
  quantity: number;
  lineSubtotal: string;
  imageUrl: string | null;
  store: OrderStore;
}

export interface OrderEvent {
  id: number;
  status: OrderStatus;
  note: string | null;
  createdAt: string;
  by: string | null;
}

export interface OrderDetails extends OrderSummary {
  notes: string | null;
  items: OrderItem[];
  history: OrderEvent[];
}

export interface OrderStats {
  total: number;
  unassigned: number;
  byStatus: Partial<Record<OrderStatus, number>>;
}

export interface AssignableAgent extends Person {
  cityId: number | null;
  cityName: string | null;
  openOrders: number;
}

export interface City {
  id: number;
  name: string;
}

export type OrderTab = 'all' | 'unassigned' | OrderStatus;

/** قيم الحقول كما هي في النموذج؛ النص الفارغ يعني بلا فلتر. */
export interface OrderFilters {
  agentId: string;
  cityId: string;
  paymentMethod: string;
  paymentStatus: string;
  from: string;
  to: string;
}

export interface OrdersPage {
  rows: OrderSummary[];
  total: number;
  totalPages: number;
}
