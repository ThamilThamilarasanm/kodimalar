// The only file that knows the server address and paths.
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { ApiError } from './errors.ts';
import type { DatabaseIssue } from './importer/describe.ts';
import type { Category, ImportRow } from './importer/rowSchema.ts';

z.config({ jitless: true }); // our security policy does not allow generated code

const url = import.meta.env.VITE_API_URL?.replace(/\/+$/, '');
const key = import.meta.env.VITE_API_KEY;
if (!url || !key) throw new Error('Set VITE_API_URL and VITE_API_KEY in admin/.env.local');
if (!key.startsWith('sb_publishable_')) throw new Error('VITE_API_KEY must be the publishable key');

const client = createClient(url, key, {
  auth: { storage: window.sessionStorage, detectSessionInUrl: false }, // closing the browser signs out
});

export const auth = client.auth;

export const photoUrl = (fileName: string) =>
  `${url}/storage/v1/object/public/photos/${fileName}`;

async function callServer<T>(name: string, values: object, answer: z.ZodType<T>): Promise<T> {
  const { data, error, status } = await client
    .rpc(name, values)
    .abortSignal(AbortSignal.timeout(20_000));
  if (error) {
    // Our functions raise codes such as PRODUCT_CHANGED as the message.
    const ours = /^[A-Z_]+$/.test(error.message);
    throw new ApiError(status === 0 ? 'NETWORK' : ours ? error.message : error.code, error.details);
  }
  return answer.parse(data);
}

const product = z.object({
  code: z.string(),
  category: z.string(),
  name_en: z.string(),
  name_ta: z.string().nullable(),
  description_en: z.string(),
  description_ta: z.string().nullable(),
  price: z.number(),
  mrp: z.number().nullable(),
  fabric: z.string().nullable(),
  sizes: z.array(z.string()),
  colours: z.array(z.string()),
  care: z.string().nullable(),
  images: z.array(z.string()),
  thumb: z.string().nullable(),
  available: z.boolean(),
  active: z.boolean(),
  row_version: z.number(),
});
export type Product = z.infer<typeof product>;

const quickEditAnswer = product.pick({ code: true, price: true, available: true, row_version: true });

export const listProducts = () => callServer('admin_list_products', {}, z.array(product));

export const quickEdit = (current: Product, change: { price?: number; available?: boolean }) =>
  callServer('admin_quick_edit', {
    product_code: current.code,
    known_version: current.row_version,
    new_price: change.price ?? current.price,
    new_available: change.available ?? current.available,
  }, quickEditAnswer);

export const getCategories = async (): Promise<Category[]> => {
  const answer = z.object({
    categories: z.array(z.object({ key: z.string(), name: z.object({ en: z.string() }) })),
  });
  const { categories } = await callServer('get_catalog', {}, answer);
  return categories.map(({ key: categoryKey, name }) => ({ key: categoryKey, name: name.en }));
};

export type ImportPhoto = { file_name: string; hash: string; width: number; height: number };

const change = z.object({ old: z.unknown(), new: z.unknown() });
const preview = z.object({
  revision: z.string(),
  products: z.array(z.object({
    code: z.string(),
    status: z.enum(['new', 'changed', 'unchanged']),
    changes: z.record(z.string(), change).nullable(),
  })),
  issues: z.array(z.custom<DatabaseIssue>((issue) => typeof issue === 'object' && issue !== null)),
});
export type Preview = z.infer<typeof preview>;

export const previewImport = (rows: ImportRow[], photos: ImportPhoto[]) =>
  callServer('admin_preview_import', { product_rows: rows, photos }, preview);

const importCounts = z.object({ added: z.number(), changed: z.number(), unchanged: z.number() });
export type ImportCounts = z.infer<typeof importCounts>;

export const applyImport = (plan: {
  id: string; csvName: string; rows: ImportRow[]; photos: ImportPhoto[];
  baseRevision: string; confirmed: boolean;
}) =>
  callServer('admin_apply_import', {
    import_id: plan.id, csv_name: plan.csvName, product_rows: plan.rows, photos: plan.photos,
    base_revision: plan.baseRevision, confirmed: plan.confirmed,
  }, importCounts);

/** The name comes from the content, so a file that already exists is the same file. */
export async function uploadPhoto(fileName: string, photo: Blob): Promise<void> {
  const { error } = await client.storage.from('photos').upload(fileName, photo, {
    contentType: 'image/webp', cacheControl: '31536000',
  });
  if (!error || ('statusCode' in error && String(error.statusCode) === '409')) return;
  throw new ApiError(error.name === 'StorageUnknownError' ? 'NETWORK' : 'PHOTO_NOT_UPLOADED', error.message);
}

/** The database decides who is an admin; this asks it with a small request. */
export async function isAdmin(): Promise<boolean> {
  try {
    await callServer('admin_list_imports', {}, z.unknown());
    return true;
  } catch (error) {
    if (error instanceof ApiError && error.code === 'NOT_ALLOWED') return false;
    throw error;
  }
}
