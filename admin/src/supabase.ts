// The only file that knows the server address and paths.
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { ApiError } from './errors.ts';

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

async function callAdmin<T>(name: string, values: object, answer: z.ZodType<T>): Promise<T> {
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

export const listProducts = () => callAdmin('admin_list_products', {}, z.array(product));

export const quickEdit = (current: Product, change: { price?: number; available?: boolean }) =>
  callAdmin('admin_quick_edit', {
    product_code: current.code,
    known_version: current.row_version,
    new_price: change.price ?? current.price,
    new_available: change.available ?? current.available,
  }, quickEditAnswer);

/** The database decides who is an admin; this asks it with a small request. */
export async function isAdmin(): Promise<boolean> {
  try {
    await callAdmin('admin_list_imports', {}, z.unknown());
    return true;
  } catch (error) {
    if (error instanceof ApiError && error.code === 'NOT_ALLOWED') return false;
    throw error;
  }
}
