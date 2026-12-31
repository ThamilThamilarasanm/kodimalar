// Test products, and the calls the admin page will make.
import { randomUUID } from 'node:crypto';
import { as, revision, value, type Db } from './db.ts';

export type Row = {
  code: string; category: string; name_en: string; name_ta: string | null;
  description_en: string; description_ta: string | null;
  price: number; mrp: number | null; fabric: string | null;
  sizes: string[]; colours: string[]; care: string | null; images: string[];
  available: boolean; active: boolean; row_version: number | null;
};
export type Photo = { file_name: string; hash: string; width: number; height: number };
export type Change = { old: unknown; new: unknown };
export type Issue = { level: string; type: string; code?: string; [key: string]: unknown };
export type Preview = {
  revision: string;
  products: { code: string; status: string; changes: Record<string, Change> | null }[];
  issues: Issue[];
};
export type Counts = { added: number; changed: number; unchanged: number };

export const row = (code: string, changes: Partial<Row> = {}): Row => ({
  code, category: 'sarees', name_en: `Saree ${code}`, name_ta: 'புடவை',
  description_en: 'Soft cotton saree', description_ta: 'மென்மையான பருத்திப் புடவை',
  price: 1499, mrp: 1899, fabric: 'Cotton', sizes: [], colours: ['Maroon', 'Green'],
  care: null, images: ['shared.jpg'], available: true, active: true, row_version: null,
  ...changes,
});

/** A photo whose content is decided by one hex digit. */
export const photo = (file_name: string, digit: string): Photo => ({
  file_name, hash: digit.repeat(64), width: 1200, height: 1600,
});

export async function emptyCatalog(db: Db): Promise<void> {
  await db.query('delete from public.products');
  await db.query('delete from public.images');
  await db.query('delete from public.import_history');
}

/** Pretends the browser uploaded both sizes of each photo. */
export async function upload(db: Db, photos: Photo[]): Promise<void> {
  for (const { hash } of photos) {
    await db.query(
      `insert into storage.objects (bucket_id, name) values ('photos', $1), ('photos', $2)`,
      [`${hash}-thumb.webp`, `${hash}-large.webp`],
    );
  }
}

export const preview = (db: Db, rows: Row[], photos: Photo[] = []) =>
  as(db, 'admin', () =>
    value<Preview>(db, 'select public.admin_preview_import($1, $2)', [
      JSON.stringify(rows), JSON.stringify(photos),
    ]));

type Options = { id?: string; base?: string; confirmed?: boolean };

export async function apply(
  db: Db, rows: Row[], photos: Photo[] = [], options: Options = {},
): Promise<Counts> {
  const base = options.base ?? (await revision(db));
  return as(db, 'admin', () =>
    value<Counts>(db, 'select public.admin_apply_import($1, $2, $3, $4, $5, $6)', [
      options.id ?? randomUUID(), 'products.csv', JSON.stringify(rows), JSON.stringify(photos),
      base, options.confirmed ?? false,
    ]));
}

/** Starts from an empty catalog, then imports these rows with one shared photo. */
export async function startWith(db: Db, rows: Row[]): Promise<void> {
  await emptyCatalog(db);
  const photos = [photo('shared.jpg', 'a')];
  await upload(db, photos);
  await apply(db, rows, photos);
}

export const quickEdit = (
  db: Db, code: string, version: number, price: number, available: boolean,
) =>
  as(db, 'admin', () =>
    value<{ code: string; price: number; available: boolean; row_version: number }>(
      db, 'select public.admin_quick_edit($1, $2, $3, $4)', [code, version, price, available],
    ));
