import { describe, expect, test } from 'vitest';
import { protectCell, readCsv, restoreCell, templateColumns, type Column } from './csv.ts';
import { checkRows } from './rowSchema.ts';

const header = templateColumns.join(',');
const bytes = (text: string) => new TextEncoder().encode(text);
const quote = (value: string) => `"${value.replaceAll('"', '""')}"`;

const good: Record<Column, string> = {
  product_code: 'SAR-001', category: 'Sarees', name_en: 'Cotton saree', name_ta: 'பருத்திப் புடவை',
  description_en: 'Soft, light', description_ta: 'மென்மையானது', price: '1499', mrp: '1899',
  fabric: 'Cotton', sizes: '', colours: 'Maroon|Green', care: 'Hand wash', images: 'sar-001-1.jpg',
  available: 'yes', active: 'yes', row_version: '',
};
const line = (changes: Partial<Record<Column, string>> = {}) =>
  [...templateColumns, 'row_version' as const].map((c) => quote({ ...good, ...changes }[c])).join(',');
const file = (...lines: string[]) => [`${header},row_version`, ...lines].join('\r\n');

const categories = [{ key: 'sarees', name: 'Sarees' }, { key: 'kurtis-tops', name: 'Kurtis & Tops' }];
const photos = new Set(['sar-001-1.jpg', 'sar-001-2.png']);
const check = (text: string) => {
  const csv = readCsv(bytes(text));
  const checked = checkRows(csv.rows, categories, photos);
  return { rows: checked.rows, issues: [...csv.issues, ...checked.issues] };
};

test('a good row is read completely', () => {
  expect(check(file(line({ row_version: '3', sizes: ' S | M ||L' })))).toEqual({
    issues: [],
    rows: [{
      code: 'SAR-001', category: 'sarees', name_en: 'Cotton saree', name_ta: 'பருத்திப் புடவை',
      description_en: 'Soft, light', description_ta: 'மென்மையானது', price: 1499, mrp: 1899,
      fabric: 'Cotton', sizes: ['S', 'M', 'L'], colours: ['Maroon', 'Green'], care: 'Hand wash',
      images: ['sar-001-1.jpg'], available: true, active: true, row_version: 3,
    }],
  });
});

describe('row rules', () => {
  const long = (length: number) => 'அ'.repeat(length);
  const manyValues = (count: number) => Array.from({ length: count }, (_, i) => `c${i}`).join('|');

  test.each<[Column, string]>([
    ['product_code', 'sar-001'], ['product_code', 'KUR-12345'],
    ['category', 'sarees'], ['category', 'KURTIS & TOPS'],
    ['name_en', long(120)], ['name_ta', long(120)], ['name_ta', ''],
    ['description_en', long(2000)], ['description_ta', ''], ['description_ta', 'என்ன? இது'],
    ['price', '1499.00'], ['price', '1'], ['mrp', ''], ['mrp', '1499'],
    ['sizes', manyValues(20)], ['colours', ''], ['fabric', long(200)], ['care', long(500)],
    ['images', 'SAR-001-1.JPG'], ['images', 'sar-001-1.jpg|sar-001-2.png'],
    ['available', 'NO'], ['active', 'Yes'], ['row_version', '12'],
  ])('%s accepts %s', (column, value) => {
    expect(check(file(line({ [column]: value }))).issues).toEqual([]);
  });

  test.each<[Column, string, RegExp]>([
    ['product_code', '', /such as SAR-001/], ['product_code', 'SAR001', /such as SAR-001/],
    ['product_code', 'MAR-001', /into a date/],
    ['category', 'Saree', /"Saree" is not a category. Use one of: Sarees, Kurtis & Tops/],
    ['category', '', /empty/],
    ['name_en', '', /empty/], ['name_en', long(121), /120/], ['name_ta', long(121), /120/],
    ['name_ta', '?????? ????', /CSV UTF-8/], ['description_ta', 'x ?? y', /CSV UTF-8/],
    ['description_en', '', /empty/], ['description_en', long(2001), /2,000/],
    ['description_ta', long(2001), /2,000/],
    ['price', '', /1499/], ['price', '1,499', /without ₹ or commas/], ['price', '₹1499', /without ₹/],
    ['price', '14.50', /whole number/], ['price', '0', /1 to 1000000/], ['price', '1000001', /1 to 1000000/],
    ['mrp', '999', /MRP 999 is lower than the price 1499/], ['mrp', 'abc', /whole number/],
    ['sizes', 'S|s', /twice/], ['sizes', manyValues(21), /at most 20/], ['colours', 'Red|Red', /twice/],
    ['fabric', long(201), /200/], ['care', long(501), /500/],
    ['images', '', /has no photo/], ['images', 'my photo.jpg', /Rename/], ['images', 'sar-001-1.gif', /Rename/],
    ['images', 'sar-009.jpg', /was not selected/], ['images', 'sar-001-1.jpg|SAR-001-1.jpg', /twice/],
    ['available', '', /yes or no/], ['active', 'maybe', /yes or no/],
    ['row_version', '1.5', /as it was exported/],
  ])('%s refuses "%s"', (column, value, message) => {
    const { issues } = check(file(line({ [column]: value })));
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ level: 'error', row: 2, column });
    expect(issues[0].message).toMatch(message);
  });

  test('a repeated code names the other row, and several errors come together', () => {
    const { issues } = check(file(line(), line({ price: 'x', available: '' }), line({ product_code: 'SAR-2' })));
    expect(issues.map((i) => [i.row, i.column])).toEqual([
      [3, 'product_code'], [3, 'price'], [3, 'available'], [4, 'product_code'],
    ]);
    expect(issues[0].message).toMatch(/also on row 2/);
  });
});

describe('reading the file', () => {
  const errors = (data: Uint8Array) => readCsv(data).issues.map((issue) => issue.message).join();

  test('works with and without a byte order mark', () => {
    expect(check(file(line())).rows).toEqual(check(`\uFEFF${file(line())}`).rows);
    expect(check(`\uFEFF${file(line())}`).issues).toEqual([]);
  });

  test('refuses UTF-16, with or without a mark, and spreadsheets', () => {
    const utf16 = Uint8Array.from([...file(line())].flatMap((c) => [c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8]));
    expect(errors(Uint8Array.from([255, 254, ...utf16]))).toMatch(/CSV UTF-8/);
    expect(errors(Uint8Array.from([...header].flatMap((c) => [c.charCodeAt(0), 0])))).toMatch(/CSV UTF-8/);
    expect(errors(Uint8Array.from([0x50, 0x4b, 3, 4, 0, 0]))).toMatch(/CSV UTF-8/);
  });

  test('row numbers stay right after line breaks and blank rows', () => {
    const { rows, issues } = check(file(
      line({ description_en: 'First, line\r\nSecond "line"' }), '', ',,,', line({ product_code: 'BAD' }),
    ));
    expect(rows[0].description_en).toBe('First, line\nSecond "line"');
    expect(issues.map((issue) => issue.row)).toEqual([5]);
  });

  test('the first row must have each column once', () => {
    expect(errors(bytes('product_code,price\nSAR-001,5'))).toMatch(/Missing columns: category, .*images/);
    expect(errors(bytes(`${header},Price\n`))).toMatch(/price is there twice/);
    const { rows, issues } = readCsv(bytes(`${header.toUpperCase()}, Notes \n${line().replace(/,""$/, ',hello')}`));
    expect(rows).toHaveLength(1);
    expect(issues).toMatchObject([{ level: 'warning', column: 'notes' }]);
  });

  test('broken, empty and oversized files are explained', () => {
    expect(errors(bytes(''))).toMatch(/Missing columns/);
    expect(errors(bytes(header))).toMatch(/no products/);
    expect(errors(bytes(`${file(line())}\r\n"open`))).toMatch(/quotation mark/);
    expect(errors(bytes(file(`${line()},extra`)))).toMatch(/more cells/);
    expect(errors(bytes(file(...Array<string>(1001).fill(line()))))).toMatch(/limit is 1000/);
    expect(errors(new Uint8Array(2 * 1024 * 1024 + 1))).toMatch(/2 MB/);
  });

  test('cells that look like formulas survive export and import', () => {
    for (const value of ['=1+1', '-5', "'=x", "''=x", '+91', '@name', 'normal', "'quoted'"]) {
      expect(restoreCell(protectCell(value)), value).toBe(value);
      expect(protectCell(value)).not.toMatch(/^[=+\-@]/);
    }
    expect(check(file(line({ care: protectCell('-5') }))).rows[0].care).toBe('-5');
  });
});
