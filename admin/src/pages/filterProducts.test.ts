import { expect, test } from 'vitest';
import type { Product } from '../supabase.ts';
import { filterProducts, parsePrice, type Show } from './filterProducts.ts';

const product = (code: string, changes: Partial<Product> = {}): Product => ({
  code, category: 'sarees', name_en: 'Cotton saree', name_ta: 'பருத்திப் புடவை',
  description_en: 'x', description_ta: null, price: 1499, mrp: null, fabric: null,
  sizes: [], colours: [], care: null, images: [], thumb: null,
  available: true, active: true, row_version: 1, ...changes,
});
const products = [
  product('SAR-001'),
  product('SAR-002', { available: false, name_en: 'Silk saree' }),
  product('KUR-001', { active: false }),
];
const codes = (search: string, show: Show = 'All', keep: string[] = []) =>
  filterProducts(products, search, show, new Set(keep)).map((p) => p.code);

test('search looks in the code and both names, in any order', () => {
  expect(codes('sar-002')).toEqual(['SAR-002']);
  expect(codes('saree silk')).toEqual(['SAR-002']);
  expect(codes('புடவை')).toHaveLength(3);
  expect(codes('lehenga')).toEqual([]);
});

test('the filter separates available, sold-out and hidden products', () => {
  expect(codes('', 'Available')).toEqual(['SAR-001']);
  expect(codes('', 'Sold out')).toEqual(['SAR-002']);
  expect(codes('', 'Hidden')).toEqual(['KUR-001']);
});

test('a product edited under the filter stays in view', () => {
  expect(codes('', 'Available', ['SAR-002'])).toEqual(['SAR-001', 'SAR-002']);
});

test('a price is a whole number from 1 to 1,000,000', () => {
  expect(parsePrice(' 1299 ')).toBe(1299);
  for (const text of ['', '0', '12.5', '1,299', '₹1299', '1000001', '-5']) {
    expect(parsePrice(text), text).toBeNull();
  }
});
