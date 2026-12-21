import { FacetKey, Product, ProductFilters, ProductSort } from './product.models';

export const CURRENCY = 'د.ل';

export const FACET_KEYS: readonly FacetKey[] = [
  'category',
  'store',
  'status',
  'availability',
  'discount',
  'featured',
];

/** الخيارات الثابتة؛ التصنيفات والمحلات تأتي من الخادم. */
export const FIXED_FACETS: Record<
  Exclude<FacetKey, 'category' | 'store'>,
  readonly { value: string; label: string }[]
> = {
  status: [
    { value: 'yes', label: 'نشط' },
    { value: 'no', label: 'غير نشط' },
  ],
  availability: [
    { value: 'yes', label: 'متوفر' },
    { value: 'no', label: 'غير متوفر' },
  ],
  discount: [
    { value: 'yes', label: 'عليه تخفيض' },
    { value: 'no', label: 'بدون تخفيض' },
  ],
  featured: [
    { value: 'yes', label: 'منتج مميز' },
    { value: 'no', label: 'غير مميز' },
  ],
};

export function emptyFilters(): ProductFilters {
  return {
    facets: { category: [], store: [], status: [], availability: [], discount: [], featured: [] },
    min: '',
    max: '',
  };
}

export function hasDiscount(product: Pick<Product, 'price' | 'discountPrice'>): boolean {
  if (product.discountPrice == null) {
    return false;
  }
  const discount = Number(product.discountPrice);
  return discount > 0 && discount < Number(product.price);
}

export function effectivePrice(product: Pick<Product, 'price' | 'discountPrice'>): number {
  return Number(hasDiscount(product) ? product.discountPrice : product.price);
}

export function discountPercent(product: Pick<Product, 'price' | 'discountPrice'>): number {
  return hasDiscount(product)
    ? Math.round((1 - Number(product.discountPrice) / Number(product.price)) * 100)
    : 0;
}

const priceFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });

export function formatPrice(value: string | number): string {
  return `${priceFormat.format(Number(value))} ${CURRENCY}`;
}

export function toLatinDigits(text: string): string {
  return text
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace('٫', '.')
    .trim();
}

export interface PriceRange {
  min: number | null;
  max: number | null;
  error: string;
}

/** عند وجود خطأ لا يُطبَّق فلتر السعر، وتُعرض الرسالة بجانب الحقلين. */
export function priceRange(filters: Pick<ProductFilters, 'min' | 'max'>): PriceRange {
  const min = parseBound(filters.min);
  const max = parseBound(filters.max);
  if (Number.isNaN(min) || Number.isNaN(max)) {
    return { min: null, max: null, error: 'أدخل رقمًا يساوي صفرًا أو أكبر.' };
  }
  if (min !== null && max !== null && min > max) {
    return { min: null, max: null, error: 'الحد الأدنى أكبر من الحد الأعلى.' };
  }
  return { min, max, error: '' };
}

function parseBound(text: string): number | null {
  const value = toLatinDigits(text);
  if (!value) {
    return null;
  }
  return /^\d+(\.\d*)?$/.test(value) ? Number(value) : NaN;
}

/** يوحّد أشكال الحروف العربية حتى يجد البحث «احمر» في «أحمر». */
export function foldText(text: string): string {
  return toLatinDigits(text)
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');
}

export function facetValue(product: Product, key: FacetKey): string {
  switch (key) {
    case 'category':
      return String(product.categoryId);
    case 'store':
      return String(product.storeId);
    case 'status':
      return product.isActive ? 'yes' : 'no';
    case 'availability':
      return product.isAvailable ? 'yes' : 'no';
    case 'discount':
      return hasDiscount(product) ? 'yes' : 'no';
    case 'featured':
      return product.isFeatured ? 'yes' : 'no';
  }
}

/** `skip` يستثني مجموعة واحدة حتى تُحسب أعداد خياراتها وفق بقية الفلاتر. */
export function filterProducts(
  products: readonly Product[],
  query: string,
  filters: ProductFilters,
  skip?: FacetKey,
): Product[] {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  const range = priceRange(filters);
  const keys = FACET_KEYS.filter((key) => key !== skip && filters.facets[key].length > 0);

  return products.filter((product) => {
    if (words.length) {
      const text = foldText(`${product.name} ${product.sku ?? ''} ${product.store?.name ?? ''}`);
      if (!words.every((word) => text.includes(word))) {
        return false;
      }
    }
    if (!keys.every((key) => filters.facets[key].includes(facetValue(product, key)))) {
      return false;
    }
    const price = effectivePrice(product);
    return (range.min === null || price >= range.min) && (range.max === null || price <= range.max);
  });
}

export function countBy(products: readonly Product[], key: FacetKey): Map<string, number> {
  const counts = new Map<string, number>();
  for (const product of products) {
    const value = facetValue(product, key);
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return counts;
}

const byDefault = (a: Product, b: Product) => a.sortOrder - b.sortOrder || b.id - a.id;

const SORTERS: Record<ProductSort, (a: Product, b: Product) => number> = {
  default: byDefault,
  newest: (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  oldest: (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
  'price-asc': (a, b) => effectivePrice(a) - effectivePrice(b),
  'price-desc': (a, b) => effectivePrice(b) - effectivePrice(a),
  name: (a, b) => a.name.localeCompare(b.name, 'ar'),
  featured: (a, b) => Number(b.isFeatured) - Number(a.isFeatured),
};

export function sortProducts(products: readonly Product[], sort: ProductSort): Product[] {
  return [...products].sort((a, b) => SORTERS[sort](a, b) || byDefault(a, b));
}

export function primaryImage(product: Product): string | null {
  const images = product.images ?? [];
  return (images.find((image) => image.isPrimary) ?? images[0])?.url ?? null;
}

/** صيغة العدد العربية: منتج واحد، منتجان، 3 منتجات، 11 منتجًا. `oblique` لما يأتي بعد «من» أو مضاف. */
export function countProducts(count: number, oblique = false): string {
  if (count === 0) return 'لا منتجات';
  if (count === 1) return 'منتج واحد';
  if (count === 2) return oblique ? 'منتجين' : 'منتجان';
  const rest = count % 100;
  if (rest >= 3 && rest <= 10) return `${count} منتجات`;
  return rest < 3 ? `${count} منتج` : `${count} منتجًا`;
}

export function productsCsv(products: readonly Product[]): string {
  const header = [
    'ID',
    'اسم المنتج',
    'المحل',
    'التصنيف',
    'SKU',
    'السعر الأصلي',
    'سعر التخفيض',
    'الحالة',
    'التوفر',
    'مميز',
    'تاريخ الإضافة',
  ];
  const rows = products.map((product) => [
    String(product.id),
    product.name,
    product.store?.name ?? '',
    product.category?.name ?? '',
    product.sku ?? '',
    product.price,
    product.discountPrice ?? '',
    product.isActive ? 'نشط' : 'غير نشط',
    product.isAvailable ? 'متوفر' : 'غير متوفر',
    product.isFeatured ? 'نعم' : 'لا',
    product.createdAt.slice(0, 10),
  ]);
  // BOM حتى يقرأ Excel العربية بترميز UTF-8.
  return `\uFEFF${[header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
}

/** الفاصلة العليا تمنع Excel من تنفيذ نص يبدأ برمز معادلة. */
function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

const TONES = [1, 3, 5, 8];

/** لون ثابت لكل تصنيف من ألوان القالب. */
export function toneClass(product: Pick<Product, 'categoryId'>): string {
  return `prl-tone-${TONES[product.categoryId % TONES.length]}`;
}
