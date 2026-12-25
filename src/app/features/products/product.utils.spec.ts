import { Product } from './product.models';
import {
  countBy,
  countProducts,
  discountPercent,
  effectivePrice,
  emptyFilters,
  filterProducts,
  priceRange,
  productsCsv,
  sortProducts,
} from './product.utils';

function product(id: number, change: Partial<Product> = {}): Product {
  return {
    id,
    storeId: 1,
    categoryId: 1,
    name: `منتج ${id}`,
    description: null,
    shortDescription: null,
    sku: `SKU-${id}`,
    price: '100.000',
    discountPrice: null,
    isFeatured: false,
    sortOrder: 0,
    isActive: true,
    isAvailable: true,
    createdAt: `2026-01-0${id}T00:00:00.000Z`,
    updatedAt: `2026-01-0${id}T00:00:00.000Z`,
    store: { id: 1, name: 'متجر الورد' },
    category: { id: 1, name: 'ورد' },
    images: [],
    ...change,
  };
}

const ids = (products: Product[]) => products.map((item) => item.id);

describe('product pricing', () => {
  it('uses a valid discount and ignores an invalid one', () => {
    const sale = { price: '100.000', discountPrice: '80.000' };
    expect(effectivePrice(sale)).toBe(80);
    expect(discountPercent(sale)).toBe(20);
    expect(effectivePrice({ price: '100', discountPrice: '120' })).toBe(100);
    expect(discountPercent({ price: '0', discountPrice: '0' })).toBe(0);
  });

  it('validates the price range and accepts Arabic digits', () => {
    expect(priceRange({ min: '١٠', max: '' })).toEqual({ min: 10, max: null, error: '' });
    expect(priceRange({ min: '-5', max: '' }).error).not.toBe('');
    expect(priceRange({ min: '50', max: '10' }).error).not.toBe('');
  });
});

describe('product filtering', () => {
  const list = [
    product(1, { name: 'بوكيه أحمر' }),
    product(2, { storeId: 2, discountPrice: '40.000' }),
    product(3, { storeId: 2, categoryId: 2, isActive: false }),
  ];

  it('searches name, SKU and store with folded Arabic letters', () => {
    expect(ids(filterProducts(list, 'احمر', emptyFilters()))).toEqual([1]);
    expect(ids(filterProducts(list, 'sku-2', emptyFilters()))).toEqual([2]);
    expect(filterProducts(list, 'الورد', emptyFilters())).toHaveLength(3);
  });

  it('filters by the effective price', () => {
    expect(ids(filterProducts(list, '', { ...emptyFilters(), max: '50' }))).toEqual([2]);
  });

  it('counts a facet with the other filters but not its own', () => {
    const filters = emptyFilters();
    filters.facets.store = ['2'];
    filters.facets.category = ['1'];
    expect(ids(filterProducts(list, '', filters))).toEqual([2]);
    const counts = countBy(filterProducts(list, '', filters, 'category'), 'category');
    expect([...counts]).toEqual([
      ['1', 1],
      ['2', 1],
    ]);
  });
});

describe('product sorting', () => {
  it('sorts by effective price and breaks ties consistently', () => {
    const list = [product(1), product(2, { discountPrice: '10' }), product(3)];
    expect(ids(sortProducts(list, 'price-asc'))).toEqual([2, 3, 1]);
    expect(ids(sortProducts(list, 'oldest'))).toEqual([1, 2, 3]);
    expect(ids(sortProducts([product(1), product(2, { isFeatured: true })], 'featured'))).toEqual([2, 1]);
  });
});

describe('product text', () => {
  it('writes an Excel-friendly CSV and neutralises formulas', () => {
    const csv = productsCsv([product(1, { name: '=1+"2"' })]);
    expect(csv.startsWith('\uFEFF"ID"')).toBe(true);
    expect(csv).toContain(`"'=1+""2"""`);
  });

  it('declines the counted noun', () => {
    expect(countProducts(2, true)).toBe('منتجين');
    expect([1, 2, 5, 12, 100, 103].map((count) => countProducts(count))).toEqual([
      'منتج واحد',
      'منتجان',
      '5 منتجات',
      '12 منتجًا',
      '100 منتج',
      '103 منتجات',
    ]);
  });
});
