import { expect, test } from 'vitest';
import { apply, emptyCatalog, photo, row, startWith, upload } from './catalog.ts';
import { as, revision, rolledBack, value, type Db } from './db.ts';

type Catalog = {
  revision: string;
  categories: { key: string }[];
  products: { code: string; available: boolean; sizes: string[]; images: { large: string }[] }[];
};
const catalog = (db: Db) =>
  as(db, 'visitor', () => value<Catalog>(db, 'select public.get_catalog()'));

test('hidden products are missing, sold-out ones stay, newest come first', () =>
  rolledBack(async (db) => {
    await startWith(db, [
      row('SAR-001'), row('SAR-002', { active: false }), row('SAR-003', { available: false }),
    ]);
    await apply(db, [row('SAR-004')]);
    expect((await catalog(db)).products.map((p) => [p.code, p.available])).toEqual([
      ['SAR-004', true], ['SAR-003', false], ['SAR-001', true],
    ]);
  }));

test('photos keep the order of the file', () =>
  rolledBack(async (db) => {
    const photos = [photo('back.jpg', '1'), photo('front.jpg', '2')];
    await emptyCatalog(db);
    await upload(db, photos);
    await apply(db, [row('SAR-001', { images: ['front.jpg', 'back.jpg'] })], photos);
    const [product] = (await catalog(db)).products;
    expect(product.images.map((image) => image.large[0])).toEqual(['2', '1']);
  }));

test('an empty catalog has empty lists, not null', () =>
  rolledBack(async (db) => {
    await emptyCatalog(db);
    expect((await catalog(db)).products).toEqual([]);
    await db.query('delete from public.categories');
    expect((await catalog(db)).categories).toEqual([]);
  }));

test('status and catalog have the same revision', () =>
  rolledBack(async (db) => {
    await startWith(db, [row('SAR-001')]);
    const status = await as(db, 'visitor', () =>
      value<{ revision: string }>(db, 'select public.get_status()'));
    expect(status.revision).toBe(await revision(db));
    expect((await catalog(db)).revision).toBe(status.revision);
  }));
