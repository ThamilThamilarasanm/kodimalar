import { expect, test } from 'vitest';
import type { Product } from '../supabase.ts';
import { readCsv } from './csv.ts';
import { describeChanges, describeIssue } from './describe.ts';
import { exportCsv, templateCsv } from './exportCsv.ts';
import { checkRows } from './rowSchema.ts';

const categories = [{ key: 'sarees', name: 'Sarees' }, { key: 'kurtis-tops', name: 'Kurtis & Tops' }];
const read = (text: string, photos: string[]) => {
  const csv = readCsv(new TextEncoder().encode(text));
  const checked = checkRows(csv.rows, categories, new Set(photos));
  return { rows: checked.rows, issues: [...csv.issues, ...checked.issues] };
};

test('an exported product reads back exactly the same', () => {
  const product: Product = {
    code: 'KUR-001', category: 'kurtis-tops', name_en: 'Kurti, "blue" & white', name_ta: 'நீல குர்தி',
    description_en: 'Line one\nLine two', description_ta: '=அழகு', price: 699, mrp: null,
    fabric: '-5% shrink', sizes: ['S', 'M'], colours: [], care: "'=quoted", images: ['a.jpg', 'b.png'],
    thumb: null, available: false, active: true, row_version: 7,
  };
  const { rows, issues } = read(exportCsv([product], categories), ['a.jpg', 'b.png']);
  const { thumb: _, ...expected } = product;
  expect(issues).toEqual([]);
  expect(rows).toEqual([expected]);
});

test('the template passes its own checks', () => {
  const { rows, issues } = read(templateCsv, ['sar-101-1.jpg', 'sar-101-2.jpg', 'kur-101-1.jpg']);
  expect(issues).toEqual([]);
  expect(rows).toHaveLength(2);
});

test('changes are shown in words', () => {
  expect(describeChanges({
    price: { old: 1499, new: 100000 }, available: { old: true, new: false },
    care: { old: null, new: 'Dry clean' }, category: { old: 'sarees', new: 'kurtis-tops' },
    images: { old: [{ name: 'a.jpg', hash: '1' }], new: [{ name: 'a.jpg', hash: '2' }, { name: 'b.jpg', hash: '3' }] },
  }, categories)).toEqual([
    { label: 'Category', before: 'Sarees', after: 'Kurtis & Tops' },
    { label: 'Price', before: '₹1,499', after: '₹1,00,000' },
    { label: 'Care', before: '(empty)', after: 'Dry clean' },
    { label: 'Photos', before: 'a.jpg', after: 'a.jpg, b.jpg (new picture for a.jpg)' },
    { label: 'Available', before: 'yes', after: 'no' },
  ]);
});

test('things to confirm are explained, with the row', () => {
  const rows = new Map([['SAR-004', 3]]);
  const changes = { price: { old: 1299, new: 1499 } };
  const describe = (issue: Parameters<typeof describeIssue>[0]) => describeIssue(issue, rows, categories);

  const old = describe({ level: 'confirm', type: 'OLD_FILE', code: 'SAR-004', changes });
  expect(old).toMatchObject({ level: 'confirm', row: 3 });
  expect(old.message).toContain('Price from ₹1,299 to ₹1,499');
  expect(describe({
    level: 'confirm', type: 'UNDOES_QUICK_EDIT', code: 'SAR-004', changes,
    quick_edited_at: '2027-01-03T20:00:00Z', // already 4 January in India
  }).message).toContain('on 4 Jan');
  expect(describe({
    level: 'confirm', type: 'SHARED_PHOTO', photo: 'a.jpg', codes: ['SAR-004', 'SAR-014'],
    codes_not_in_file: ['SAR-014'],
  }).message).toContain('SAR-014, which is not in your file');
});
