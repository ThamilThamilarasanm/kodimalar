// Signs in like a person would, against the local Supabase. Never against a shared project.
import { createHmac, randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import pg from 'pg';

const apiUrl = process.env.VITE_API_URL ?? '';
const secretKey = process.env.LOCAL_SECRET_KEY ?? '';
if (!apiUrl.startsWith('http://127.0.0.1:')) throw new Error('These tests may only use 127.0.0.1');

const password: string = randomUUID();
const admin = `admin-${randomUUID()}@example.test`;
const other = `other-${randomUUID()}@example.test`;
let adminSecret = '';

async function createUser(email: string): Promise<string> {
  const response = await fetch(`${apiUrl}/auth/v1/admin/users`, {
    method: 'POST',
    headers: { apikey: secretKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  if (!response.ok) throw new Error(`Could not create a user: ${response.status}`);
  return ((await response.json()) as { id: string }).id;
}

async function sql(text: string, values: unknown[] = []) {
  const db = new pg.Client('postgresql://postgres:postgres@127.0.0.1:54322/postgres');
  await db.connect();
  try {
    return (await db.query(text, values)).rows;
  } finally {
    await db.end();
  }
}

/** The code an authenticator app would show now. */
function totp(secret: string): string {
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

async function enterPassword(page: Page, email: string, value = password) {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(value);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

async function enterCode(page: Page, code: string) {
  await page.getByLabel('6-digit code').fill(code);
  await page.getByRole('button', { name: 'Continue' }).click();
}

async function setUpApp(page: Page): Promise<string> {
  await page.getByRole('button', { name: 'I have the app' }).click();
  await expect(page.getByAltText('QR code for the authenticator app')).toBeVisible();
  const secret = await page.locator('code').innerText();
  await enterCode(page, totp(secret));
  return secret;
}

const saree = (page: Page) => page.getByRole('listitem', { name: /SAR-001/ });
const publicProduct = async () => {
  const response = await fetch(`${apiUrl}/rest/v1/rpc/get_catalog`, {
    headers: { apikey: process.env.VITE_API_KEY! },
  });
  const catalog = (await response.json()) as { products: { code: string; price: number; available: boolean }[] };
  return catalog.products.find((p) => p.code === 'SAR-001')!;
};

test.beforeAll(async () => {
  await createUser(other);
  const id = await createUser(admin);
  await sql('insert into public.admin_users (user_id) values ($1)', [id]);
});

// Anything our security policy blocks, or any crash, fails the test.
const problems: string[] = [];
test.beforeEach(({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (/Content Security Policy/i.test(message.text())) problems.push(message.text());
  });
});
test.afterEach(() => expect(problems).toEqual([]));

test('someone who is not an admin sees no products', async ({ page }) => {
  await page.goto('/');
  await enterPassword(page, other, 'not the password');
  await expect(page.getByRole('alert')).toContainText('email or password is not right');
  await enterPassword(page, other);
  await setUpApp(page);
  await expect(page.getByRole('alert')).toContainText('may not use the admin page');
  await expect(page.getByText('SAR-001')).toHaveCount(0);
});

test('an admin sets up the second step, then changes a product', async ({ page }) => {
  await page.goto('/');
  await enterPassword(page, admin);
  await expect(page.getByRole('heading', { name: 'Protect your account' })).toBeVisible();
  await expect(page.getByText('SAR-001')).toHaveCount(0);
  await page.screenshot({ path: 'test-results/shots/1-second-step.png' });
  adminSecret = await setUpApp(page);

  await saree(page).getByRole('button', { name: 'Mark sold out' }).click();
  await expect(saree(page).getByRole('status')).toHaveText('Marked sold out.');
  expect((await publicProduct()).available).toBe(false);

  await saree(page).getByRole('button', { name: 'Change price' }).click();
  const price = saree(page).getByLabel('New price');
  await price.fill('99999');
  await price.press('Enter');
  await expect(saree(page).getByRole('alert')).toContainText('higher than the MRP');
  await page.screenshot({ path: 'test-results/shots/2-price-error.png' });
  await price.fill('1299');
  await price.press('Enter');
  await expect(saree(page).getByRole('status')).toHaveText('Price changed to ₹1,299.');
  expect((await publicProduct()).price).toBe(1299);

  // Someone else changes it; this page must notice, show the new values and not overwrite them.
  await sql(`update public.products set price = 1399, row_version = row_version + 1 where code = 'SAR-001'`);
  await saree(page).getByRole('button', { name: 'Mark available' }).click();
  await expect(saree(page).getByRole('alert')).toContainText('just changed');
  await expect(saree(page)).toContainText('₹1,399');
  expect((await publicProduct()).available).toBe(false);
  await saree(page).getByRole('button', { name: 'Mark available' }).click();
  await expect(saree(page).getByRole('status')).toHaveText('Marked available.');

  await page.reload(); // the session survives a reload
  await expect(saree(page)).toBeVisible();
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: `test-results/shots/3-products-${width}.png` });
  }

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('signing in again needs a right code', async ({ page }) => {
  await page.goto('/');
  await enterPassword(page, admin);
  const right = totp(adminSecret);
  await enterCode(page, right === '000000' ? '111111' : '000000');
  await expect(page.getByRole('alert')).toContainText('code is not right');
  await expect(page.getByText('SAR-001')).toHaveCount(0);
  await enterCode(page, totp(adminSecret));
  await expect(saree(page)).toBeVisible();
});
