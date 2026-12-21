export interface StoreCity {
  id: number;
  name: string;
}

export interface StoreActivity {
  id: number;
  name: string;
}

export interface Store {
  id: number;
  name: string;
  description: string | null;
  logoUrl: string | null;
  phone: string | null;
  phoneSecondary: string | null;
  whatsappPhone: string | null;
  cityId: number | null;
  activityId: number | null;
  isActive: boolean;
  productCount?: number;
  city?: StoreCity | null;
  activity?: StoreActivity | null;
  createdAt: string;
  updatedAt: string;
}

export type StoreFilterStatus = 'all' | 'active' | 'inactive';
export type StoreFilterWhatsapp = 'all' | 'yes' | 'no';

export interface StoreListFilters {
  cityId: number | null;
  activityId: number | null;
  status: StoreFilterStatus;
  whatsapp: StoreFilterWhatsapp;
  withoutProducts: boolean;
}

export function defaultStoreListFilters(): StoreListFilters {
  return {
    cityId: null,
    activityId: null,
    status: 'all',
    whatsapp: 'all',
    withoutProducts: false,
  };
}

export interface StorePayload {
  name: string;
  logoUrl: string | null;
  phone: string;
  phoneSecondary: string | null;
  whatsappPhone: string;
  cityId: number;
  activityId: number;
  isActive: boolean;
}
