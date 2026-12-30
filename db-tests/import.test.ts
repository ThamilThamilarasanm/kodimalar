import { randomUUID } from 'node:crypto';
import { expect, test } from 'vitest';
import { apply, emptyCatalog, photo, preview, quickEdit, row, startWith, upload } from './catalog.ts';
import { ADMIN, addUsers, connect, NOT_ADMIN, refusal, revision, rolledBack, value } from './db.ts';

const productCount = 'select count(*)::int from public.products';

test('importing into an empty catalog makes every product new', () =>
  rolledBack(async (db) => {
    await emptyCatalog(db);
    const photos = [photo('shared.jpg', 'a')];
    const rows = [row('SAR-001'), row('SAR-002')];
    const before = await revision(db);

    const shown = await preview(db, rows, photos);
    expect(shown.products.map((p) => p.status)).toEqual(['new', 'new']);
    expect(shown.issues).toEqual([]);
    expect(shown.revision).toBe(before);
    expect(await value(db, productCount)).toBe(0); // the preview wrote nothing

    await upload(db, photos);
    expect(await apply(db, rows, photos)).toEqual({ added: 2, changed: 0, unchanged: 0 });
    expect(await revision(db)).not.toBe(before);
    expect(await value(db, 'select admin_email from public.import_history')).toBe('admin@example.test');
  }));

test('the same data again changes nothing', () =>
  rolledBack(async (db) => {
    const rows = [row('SAR-001'), row('SAR-002', { sizes: ['S', 'M'], mrp: null })];
    await startWith(db, rows);
    const before = await revision(db);
    expect((await preview(db, rows)).products.map((p) => p.status)).toEqual(['unchanged', 'unchanged']);
    expect(await apply(db, rows)).toEqual({ added: 0, changed: 0, unchanged: 2 });
    expect(await revision(db)).toBe(before);
  }));

test('a new price shows as one changed product', () =>
  rolledBack(async (db) => {
    await startWith(db, [row('SAR-001'), row('SAR-002')]);
    const rows = [row('SAR-001', { price: 1299 }), row('SAR-002')];
    expect((await preview(db, rows)).products).toEqual([
      { code: 'SAR-001', status: 'changed', changes: { price: { old: 1499, new: 1299 } } },
      { code: 'SAR-002', status: 'unchanged', changes: null },
    ]);
    expect(await apply(db, rows)).toEqual({ added: 0, changed: 1, unchanged: 1 });
    const { rows: saved } = await db.query(
      'select code, price, row_version from public.products order by code');
    expect(saved).toEqual([
      { code: 'SAR-001', price: 1299, row_version: 2 },
      { code: 'SAR-002', price: 1499, row_version: 1 },
    ]);
  }));

test('a different photo with the same name changes the product and its photo address', () =>
  rolledBack(async (db) => {
    await startWith(db, [row('SAR-001')]);
    const photos = [photo('shared.jpg', 'b')];
    const [product] = (await preview(db, [row('SAR-001')], photos)).products;
    expect(product.status).toBe('changed');
    expect(Object.keys(product.changes!)).toEqual(['images']);

    await upload(db, photos);
    await apply(db, [row('SAR-001')], photos);
    const catalog = await value<{ products: { images: { thumb: string }[] }[] }>(
      db, 'select public.get_catalog()');
    expect(catalog.products[0].images[0].thumb).toBe(`${'b'.repeat(64)}-thumb.webp`);
  }));

test('a replaced photo names the other products that use it', () =>
  rolledBack(async (db) => {
    await startWith(db, [row('SAR-001'), row('SAR-014')]);
    const photos = [photo('shared.jpg', 'b')];
    expect((await preview(db, [row('SAR-001')], photos)).issues).toEqual([{
      level: 'confirm', type: 'SHARED_PHOTO', photo: 'shared.jpg',
      codes: ['SAR-001', 'SAR-014'], codes_not_in_file: ['SAR-014'],
    }]);
  }));

test('an old file must be confirmed, showing both prices', () =>
  rolledBack(async (db) => {
    await startWith(db, [row('SAR-001')]);
    await quickEdit(db, 'SAR-001', 1, 1299, true);
    const { issues } = await preview(db, [row('SAR-001', { row_version: 1 })]);
    expect(issues).toEqual([{
      level: 'confirm', type: 'OLD_FILE', code: 'SAR-001',
      changes: { price: { old: 1299, new: 1499 } },
    }]);
  }));

test('undoing a quick edit must be confirmed, and is refused otherwise', () =>
  rolledBack(async (db) => {
    await startWith(db, [row('SAR-001')]);
    await quickEdit(db, 'SAR-001', 1, 1499, false);
    const rows = [row('SAR-001')];
    const { issues } = await preview(db, rows);
    expect(issues).toMatchObject([{ level: 'confirm', type: 'UNDOES_QUICK_EDIT', code: 'SAR-001' }]);

    expect((await refusal(db, () => apply(db, rows))).message).toBe('CONFIRMATION_NEEDED');
    expect(await apply(db, rows, [], { confirmed: true })).toEqual({ added: 0, changed: 1, unchanged: 0 });
    expect(await value(db, 'select quick_edited_at from public.products')).toBeNull();
  }));

test('one bad row stops the whole import', () =>
  rolledBack(async (db) => {
    await startWith(db, [row('SAR-001')]);
    const before = await revision(db);
    const rows = [row('SAR-002'), row('SAR-003', { price: 2000, mrp: 1000 })];
    expect((await refusal(db, () => apply(db, rows))).code).toBe('23514'); // broke a table rule
    expect(await value(db, productCount)).toBe(1);
    expect(await revision(db)).toBe(before);
  }));

test('problems only the database can see are listed and block the import', () =>
  rolledBack(async (db) => {
    await startWith(db, [row('SAR-001')]);
    const rows = [
      row('SAR-002', { category: 'hats' }), row('SAR-003', { images: ['lost.jpg'] }),
      row('SAR-004', { images: [] }), row('SAR-005'), row('SAR-005'),
    ];
    const { issues } = await preview(db, rows);
    expect(issues.map((issue) => [issue.level, issue.type, issue.code])).toEqual([
      ['error', 'DUPLICATE_CODE', 'SAR-005'],
      ['error', 'UNKNOWN_CATEGORY', 'SAR-002'],
      ['error', 'PHOTO_COUNT', 'SAR-004'],
      ['error', 'PHOTO_UNKNOWN', 'SAR-003'],
    ]);
    const error = await refusal(db, () => apply(db, rows, [], { confirmed: true }));
    expect(error.message).toBe('IMPORT_HAS_ERRORS');
  }));

test('products missing from the file stay as they are', () =>
  rolledBack(async (db) => {
    await startWith(db, [row('SAR-001'), row('SAR-002')]);
    const read = () => value(db, `select to_jsonb(p) from public.products p where code = 'SAR-002'`);
    const before = await read();
    await apply(db, [row('SAR-001', { price: 999 })]);
    expect(await read()).toEqual(before);
  }));

test('an import is refused when an uploaded photo is not in Storage', () =>
  rolledBack(async (db) => {
    await emptyCatalog(db);
    const photos = [photo('new.jpg', 'c')];
    const rows = [row('SAR-001', { images: ['new.jpg'] })];
    expect((await refusal(db, () => apply(db, rows, photos))).message).toBe('PHOTO_MISSING');
    await db.query(
      `insert into storage.objects (bucket_id, name) values ('photos', $1)`,
      [`${photos[0].hash}-thumb.webp`]);
    expect((await refusal(db, () => apply(db, rows, photos))).message).toBe('PHOTO_MISSING');
  }));

test('sending the same import twice applies it once', () =>
  rolledBack(async (db) => {
    await startWith(db, [row('SAR-001')]);
    const id = randomUUID();
    const base = await revision(db);
    const rows = [row('SAR-001', { price: 999 })];
    const first = await apply(db, rows, [], { id, base });
    const after = await revision(db);
    expect(await apply(db, rows, [], { id, base })).toEqual(first);
    expect(await revision(db)).toBe(after);
    expect(await value(db, 'select row_version from public.products')).toBe(2);
  }));

test('a second import made from the same preview is refused', () =>
  rolledBack(async (db) => {
    await startWith(db, [row('SAR-001')]);
    const { revision: base } = await preview(db, [row('SAR-001', { price: 999 })]);
    await apply(db, [row('SAR-001', { price: 999 })], [], { base });
    const second = () => apply(db, [row('SAR-001', { price: 888 })], [], { base });
    expect((await refusal(db, second)).message).toBe('CATALOG_CHANGED');
  }));

// Needs two connections and saved data, so it cleans up after itself.
test('of two imports at the same moment, one wins', async () => {
  const [first, second, cleaner] = await Promise.all([connect(), connect(), connect()]);
  const cleanUp = async () => {
    await cleaner.query(`delete from public.products where code in ('TST-901', 'TST-902')`);
    await cleaner.query(`delete from public.images where file_name = 'race.jpg'`);
    await cleaner.query(`delete from public.import_history where admin_email = 'admin@example.test'`);
    await cleaner.query('delete from auth.users where id in ($1, $2)', [ADMIN, NOT_ADMIN]);
  };
  try {
    await cleanUp();
    await addUsers(cleaner);
    await cleaner.query(
      `insert into public.images (file_name, hash, width, height) values ('race.jpg', $1, 1, 1)`,
      ['d'.repeat(64)]);
    const base = await revision(cleaner);
    await first.query('begin');
    await second.query('begin');
    await apply(first, [row('TST-901', { images: ['race.jpg'] })], [], { base });
    const waiting = apply(second, [row('TST-902', { images: ['race.jpg'] })], [], { base })
      .then(() => 'applied', (error: Error) => error.message);
    await expect.poll(() => value<number>(cleaner,
      `select count(*)::int from pg_stat_activity where wait_event_type = 'Lock'`)).toBe(1);
    await first.query('commit');
    expect(await waiting).toBe('CATALOG_CHANGED');
    await second.query('rollback');
    expect(await value(cleaner,
      `select string_agg(code, ',') from public.products where code like 'TST-%'`)).toBe('TST-901');
  } finally {
    await Promise.all([first.end(), second.end()]); // closing undoes anything unfinished
    await cleanUp();
    await cleaner.end();
  }
});

test('1,000 rows finish in under 5 seconds', () =>
  rolledBack(async (db) => {
    const rows = Array.from({ length: 1000 }, (_, i) => row(`SAR-${1000 + i}`));
    await startWith(db, rows);
    const changed = rows.map((r) => ({ ...r, price: 1200 }));
    const started = performance.now();
    expect(await apply(db, changed)).toEqual({ added: 0, changed: 1000, unchanged: 0 });
    expect(performance.now() - started).toBeLessThan(5000);

    const tooMany = [...rows, row('SAR-9999')];
    expect((await refusal(db, () => preview(db, tooMany))).message).toBe('ROW_LIMIT');
  }));
