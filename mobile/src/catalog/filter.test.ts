import type { Product } from '../api/types';
import { filterProducts } from './filter';

const product = (code: string, categoryKey: string, en: string, ta: string | null) =>
  ({ code, categoryKey, name: { en, ta } }) as Product;
const products = [
  product('SAR-001', 'sarees', 'Mustard cotton saree', 'கொடி புடவை'),
  product('SAR-002', 'sarees', 'Magenta silk saree', null),
  product('KUR-001', 'kurtis', 'Mustard kurti', null),
];
const found = (category: string | null, text: string) => filterProducts(products, category, text).map((p) => p.code);

test('shows everything, in the same order, without a search', () => {
  expect(found(null, '  ')).toEqual(['SAR-001', 'SAR-002', 'KUR-001']);
});

test('searches code and names, ignoring case, spaces and word order', () => {
  expect(found(null, ' sar-00 ')).toEqual(['SAR-001', 'SAR-002']);
  expect(found(null, 'SAREE  mustard')).toEqual(['SAR-001']);
  expect(found(null, 'null')).toEqual([]);
});

test('finds Tamil typed with split vowel signs', () => {
  const typed = 'கொடி'.normalize('NFD');
  expect(typed).not.toBe('கொடி');
  expect(found(null, typed)).toEqual(['SAR-001']);
});

test('searches inside the chosen category only', () => {
  expect(found('kurtis', 'mustard')).toEqual(['KUR-001']);
  expect(found('unknown', '')).toEqual([]);
});
