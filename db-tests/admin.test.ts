import { expect, test } from 'vitest';
import { apply, quickEdit, row, startWith, type Row } from './catalog.ts';
import { as, refusal, revision, rolledBack, value, type Db } from './db.ts';

const list = (db: Db) =>
  as(db, 'admin', () =>
    value<(Row & { thumb: string })[]>(db, 'select public.admin_list_products()'));

test('quick edit saves the price and availability', () =>
  rolledBack(async (db) => {
    await startWith(db, [row('SAR-001')]);
    const before = await revision(db);
    expect(await quickEdit(db, 'SAR-001', 1, 1299, false)).toEqual({
      code: 'SAR-001', price: 1299, available: false, row_version: 2,
    });
    expect(await revision(db)).not.toBe(before);
  }));

test('a quick edit that changes nothing, or is refused, keeps the revision', () =>
  rolledBack(async (db) => {
    await startWith(db, [row('SAR-001')]);
    await quickEdit(db, 'SAR-001', 1, 1299, true);
    const before = await revision(db);
    const refused = async (code: string, version: number, price: number) =>
      (await refusal(db, () => quickEdit(db, code, version, price, false))).message;

    expect(await refused('SAR-001', 1, 1000)).toBe('PRODUCT_CHANGED');
    expect(await refused('SAR-001', 2, 1900)).toBe('PRICE_ABOVE_MRP');
    expect(await refused('SAR-404', 1, 1000)).toBe('PRODUCT_NOT_FOUND');
    expect((await quickEdit(db, 'SAR-001', 2, 1299, true)).row_version).toBe(2);

    expect(await revision(db)).toBe(before);
    expect(await value(db, 'select price from public.products')).toBe(1299);
  }));

test('the product list is complete and includes hidden products', () =>
  rolledBack(async (db) => {
    const rows = Array.from({ length: 1000 }, (_, i) => row(`SAR-${1000 + i}`, { active: i !== 0 }));
    await startWith(db, rows);
    const products = await list(db);
    expect(products).toHaveLength(1000);
    expect(products.filter((p) => !p.active).map((p) => p.code)).toEqual(['SAR-1000']);
    expect(products[0].thumb).toBe(`${'a'.repeat(64)}-thumb.webp`);
  }));

test('a listed product can be imported again unchanged', () =>
  rolledBack(async (db) => {
    await startWith(db, [row('SAR-001', { sizes: ['S', 'M'], care: 'Hand wash' })]);
    expect(await apply(db, await list(db))).toEqual({ added: 0, changed: 0, unchanged: 1 });
  }));

test('business details are checked, saved, and change the revision once', () =>
  rolledBack(async (db) => {
    const details = await value<Record<string, string>>(
      db, 'select to_jsonb(b) from public.business_settings b');
    const save = (changes: Record<string, unknown>) =>
      as(db, 'admin', () =>
        db.query('select public.admin_save_business($1)', [JSON.stringify({ ...details, ...changes })]));
    const refused = async (changes: Record<string, unknown>) => {
      const error = await refusal(db, () => save(changes)) as { message: string; detail?: string };
      return [error.message, error.detail];
    };
    const before = await revision(db);

    expect(await refused({ order_template_en: 'I want {name}' }))
      .toEqual(['TEMPLATE_NEEDS_CODE', 'order_template_en']);
    expect(await refused({ enquiry_template_ta: '{code} {prise}' }))
      .toEqual(['UNKNOWN_PLACEHOLDER', 'enquiry_template_ta {prise}']);
    expect(await refused({ hours_ta: ' ' })).toEqual(['FIELD_EMPTY', 'hours_ta']);
    expect(await refused({ story_en: null })).toEqual(['FIELD_EMPTY', 'story_en']);
    await save({});
    expect(await revision(db)).toBe(before);

    await save({ hours_en: '9 am to 5 pm' });
    expect(await revision(db)).not.toBe(before);
    expect(await value(db, 'select hours_en from public.business_settings')).toBe('9 am to 5 pm');
  }));

test('the import list shows the latest 50, newest first', () =>
  rolledBack(async (db) => {
    await db.query(`
      insert into public.import_history
        (id, admin_email, csv_file_name, added_count, changed_count, unchanged_count, created_at)
      select gen_random_uuid(), 'admin@example.test', n || '.csv', 0, 1, 0,
             now() + n * interval '1 minute'
      from generate_series(1, 60) n`);
    const imports = await as(db, 'admin', () =>
      value<{ csv_file_name: string }[]>(db, 'select public.admin_list_imports()'));
    expect(imports).toHaveLength(50);
    expect(imports[0].csv_file_name).toBe('60.csv');
    expect(imports[49].csv_file_name).toBe('11.csv');
  }));
