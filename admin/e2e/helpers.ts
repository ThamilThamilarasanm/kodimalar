// Shared by the browser tests. They use the local Supabase only, never a shared project.
import { createHmac, randomUUID } from 'node:crypto';
import { expect, test as base, type Page } from '@playwright/test';
import pg from 'pg';

export const apiUrl = process.env.VITE_API_URL ?? '';
const secretKey = process.env.LOCAL_SECRET_KEY ?? '';
if (!apiUrl.startsWith('http://127.0.0.1:')) throw new Error('These tests may only use 127.0.0.1');

export const password: string = randomUUID();

export async function sql(text: string, values: unknown[] = []) {
  const db = new pg.Client('postgresql://postgres:postgres@127.0.0.1:54322/postgres');
  await db.connect();
  try {
    return (await db.query(text, values)).rows;
  } finally {
    await db.end();
  }
}

export async function createUser(kind: 'admin' | 'other'): Promise<string> {
  const email = `${kind}-${randomUUID()}@example.test`;
  const response = await fetch(`${apiUrl}/auth/v1/admin/users`, {
    method: 'POST',
    headers: { apikey: secretKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  if (!response.ok) throw new Error(`Could not create a user: ${response.status}`);
  const { id } = (await response.json()) as { id: string };
  if (kind === 'admin') await sql('insert into public.admin_users (user_id) values ($1)', [id]);
  return email;
}

/** Puts the seeded product back, and removes products from earlier runs. */
export async function resetCatalog() {
  await sql(`delete from public.products where code <> 'SAR-001'`);
  await sql('delete from public.images i where not exists (select 1 from public.product_images where image_id = i.id)');
  await sql(`update public.products set price = 1499, mrp = 1899, available = true, active = true,
    row_version = 1, quick_edited_at = null`);
  await sql('delete from public.import_history');
}

/** The code an authenticator app would show now. */
export function totp(secret: string): string {
  const bits = [...secret.replace(/=+$/, '')]
    .map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0'))
    .join('');
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hash = createHmac('sha1', key).update(counter).digest();
  const start = hash[19] & 15;
  return String((hash.readUInt32BE(start) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

export async function enterPassword(page: Page, email: string, value = password) {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(value);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

export async function enterCode(page: Page, code: string) {
  await page.getByLabel('6-digit code').fill(code);
  await page.getByRole('button', { name: 'Continue' }).click();
}

export async function setUpApp(page: Page): Promise<string> {
  await page.getByRole('button', { name: 'I have the app' }).click();
  await expect(page.getByAltText('QR code for the authenticator app')).toBeVisible();
  const secret = await page.locator('code').innerText();
  await enterCode(page, totp(secret));
  return secret;
}

export type PublicProduct = {
  code: string; price: number; available: boolean; images: { thumb: string; large: string }[];
};
/** What customers see. */
export async function publicProduct(code: string): Promise<PublicProduct | undefined> {
  const response = await fetch(`${apiUrl}/rest/v1/rpc/get_catalog`, {
    headers: { apikey: process.env.VITE_API_KEY! },
  });
  return ((await response.json()) as { products: PublicProduct[] }).products.find((p) => p.code === code);
}

export async function expectToFit(page: Page, name: string) {
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: `test-results/shots/${name}-${width}.png`, fullPage: true });
  }
  await page.setViewportSize({ width: 360, height: 740 });
}

/** Any crash, or anything our security policy blocks, fails the test. */
export const test = base.extend({
  page: async ({ page }, runTest) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      if (/Content Security Policy/i.test(message.text())) problems.push(message.text());
    });
    await runTest(page);
    expect(problems).toEqual([]);
  },
});
export { expect };
