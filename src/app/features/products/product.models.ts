export interface ProductImage {
  id: number;
  productId: number;
  url: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface NamedRef {
  id: number;
  name: string;
}

export interface Product {
  id: number;
  storeId: number;
  categoryId: number;
  name: string;
  description: string | null;
  shortDescription: string | null;
  sku: string | null;
  price: string;
  discountPrice: string | null;
  isFeatured: boolean;
  sortOrder: number;
  isActive: boolean;
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
  store?: NamedRef | null;
  category?: NamedRef | null;
  images?: ProductImage[];
}

export interface ProductCategory extends NamedRef {
  isActive: boolean;
  /** المحلات المرتبطة بالتصنيف في store_categories. */
  storeIds: number[];
}

export interface ProductUpdatePayload {
  categoryId: number;
  name: string;
  description: string | null;
  shortDescription: string | null;
  sku: string | null;
  price: string;
  discountPrice: string | null;
  isFeatured: boolean;
  sortOrder: number;
  isActive: boolean;
  isAvailable: boolean;
}

export interface ProductCreatePayload extends ProductUpdatePayload {
  storeId: number;
}

export type FacetKey = 'category' | 'store' | 'status' | 'availability' | 'discount' | 'featured';

export interface ProductFilters {
  facets: Record<FacetKey, string[]>;
  /** نص الحقل كما كتبه المستخدم؛ التحويل والتحقق في priceRange. */
  min: string;
  max: string;
}

export type ProductSort =
  | 'default'
  | 'newest'
  | 'oldest'
  | 'price-asc'
  | 'price-desc'
  | 'name'
  | 'featured';

export type ProductLayout = 'cards' | 'table';

export type ProductAction = 'view' | 'edit' | 'copy' | 'archive';

export interface ProductActionEvent {
  action: ProductAction;
  product: Product;
}

export interface FacetOption {
  value: string;
  label: string;
  count: number;
}

export type FacetOptions = Record<FacetKey, FacetOption[]>;
