// Signs in and edits products like a person would.
import type { Page } from '@playwright/test';
import {
  createUser, enterCode, enterPassword, expect, expectToFit, publicProduct, resetCatalog, setUpApp,
  sql, test, totp,
} from './helpers.ts';

const saree = (page: Page) => page.getByRole('listitem', { name: /SAR-001/ });
let admin = '';
let adminSecret = '';

test.beforeAll(async () => {
  await resetCatalog();
  admin = await createUser('admin');
});

test('someone who is not an admin sees no products', async ({ page }) => {
  const other = await createUser('other');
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
  adminSecret = await setUpApp(page);

  await saree(page).getByRole('button', { name: 'Mark sold out' }).click();
  await expect(saree(page).getByRole('status')).toHaveText(/ is now sold out\.$/);
  await expect(saree(page)).toContainText('Status: Sold out');
  expect((await publicProduct('SAR-001'))?.available).toBe(false);

  await saree(page).getByRole('button', { name: 'Change price' }).click();
  const price = saree(page).getByLabel('New price');
  await price.fill('99999');
  await price.press('Enter');
  await expect(saree(page).getByRole('alert')).toContainText('higher than the MRP');
  await price.fill('1299');
  await price.press('Enter');
  await expect(saree(page).getByRole('status')).toHaveText(/: price changed to ₹1,299\.$/);
  expect((await publicProduct('SAR-001'))?.price).toBe(1299);

  // Someone else changes it; this page must notice, show the new values and not overwrite them.
  await sql(`update public.products set price = 1399, row_version = row_version + 1 where code = 'SAR-001'`);
  await saree(page).getByRole('button', { name: 'Mark available' }).click();
  await expect(saree(page).getByRole('alert')).toContainText('just changed');
  await expect(saree(page)).toContainText('₹1,399');
  expect((await publicProduct('SAR-001'))?.available).toBe(false);
  await saree(page).getByRole('button', { name: 'Mark available' }).click();
  await expect(saree(page).getByRole('status')).toHaveText(/ is now available\.$/);

  await page.reload(); // the session survives a reload
  await expect(saree(page)).toBeVisible();
  await expectToFit(page, 'products');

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
