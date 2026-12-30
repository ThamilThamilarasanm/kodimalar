// Uploads catalogs like a person would, including mistakes and a lost connection.
import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import {
  apiUrl, createUser, enterPassword, expect, expectToFit, publicProduct, resetCatalog, setUpApp, sql, test,
} from './helpers.ts';

const header = 'product_code,category,name_en,name_ta,description_en,description_ta,price,mrp,fabric,sizes,colours,care,images,available,active';
const csv = (...rows: string[]) => ({
  name: 'products.csv', mimeType: 'text/csv', buffer: Buffer.from([header, ...rows].join('\r\n')),
});
const row = (code: string, price: string, photo = 'test-1.png') =>
  `${code},Sarees,Test ${code},சோதனை,Testing,,${price},,Cotton,,Red,,${photo},yes,yes`;
const photo = async (name = 'test-1.png', source = 'app-icon.png') => ({
  name, mimeType: 'image/png', buffer: await readFile(new URL(`../public/logo/${source}`, import.meta.url)),
});

type Chosen = ReturnType<typeof csv>;
async function check(page: Page, file: Chosen, photos: Chosen[] = []) {
  await page.getByLabel('Catalog file (CSV)').setInputFiles(file);
  await page.getByLabel('New or changed photos').setInputFiles(photos);
  await page.getByRole('button', { name: 'Check files' }).click();
}
const publish = (page: Page) => page.getByRole('button', { name: /^Publish/ });
const published = (page: Page) => page.getByText(/^Published:/);

test.beforeEach(async ({ page }) => {
  await resetCatalog();
  const admin = await createUser('admin');
  await page.goto('/');
  await enterPassword(page, admin);
  await setUpApp(page);
  await page.getByRole('link', { name: 'Upload' }).click();
});

test('a file with three errors lists all three and changes nothing', async ({ page }) => {
  await check(page, csv(row('SAR-901', '1499.5'), row('SAR902', '100'), row('SAR-903', '100', 'lost.jpg')), [await photo()]);
  await expect(page.getByRole('alert')).toContainText('Nothing was changed. Fix 3 problems');
  await expect(page.getByRole('row')).toHaveCount(4); // the heading and three errors
  await expect(page.getByRole('row').nth(1)).toContainText('without ₹ or commas');
  await expect(page.getByRole('row').nth(3)).toContainText('lost.jpg was not selected');
  await expect(publish(page)).toHaveCount(0);
  await expectToFit(page, 'upload-errors');
  expect(await publicProduct('SAR-901')).toBeUndefined();
});

test('the wrong file with many photos asks about the file', async ({ page }) => {
  await expect(page.getByText('Choose a catalog file first')).toBeVisible();
  const photos = await Promise.all(['a', 'b', 'c', 'd'].map((name) => photo(`${name}.png`)));
  await check(page, csv(row('SAR-901', '1499', '')), photos);
  await expect(page.getByRole('row').nth(1)).toContainText('This product has no photo');
  await expect(page.getByText('Did you choose the right CSV file?')).toHaveCount(1);
  await expectToFit(page, 'upload-wrong-file');
});

test('new products and photos are published once, even with a double click', async ({ page }) => {
  await check(page, csv(row('SAR-901', '1499'), row('SAR-902', '999')), [await photo()]);
  await expect(page.getByRole('heading', { name: /Ready: 2 new products/ })).toBeVisible();
  expect(await publicProduct('SAR-901')).toBeUndefined();
  await expect(page.getByText('Not published yet.')).toBeVisible();
  await expect(publish(page)).toHaveText('Publish 2 changes');
  await publish(page).dblclick();
  await expect(published(page)).toContainText('2 new products and 0 changed');
  expect(await sql('select added_count from public.import_history')).toEqual([{ added_count: 2 }]);

  const product = await publicProduct('SAR-901');
  const stored = await fetch(`${apiUrl}/storage/v1/object/public/photos/${product!.images[0].large}`);
  expect(stored.status).toBe(200);
  expect(stored.headers.get('content-type')).toBe('image/webp');
  expect(stored.headers.get('cache-control')).toContain('31536000');

  await page.getByRole('link', { name: 'Products' }).click();
  const shown = page.getByRole('listitem', { name: /SAR-901/ }).locator('img');
  await expect.poll(() => shown.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);

  // The same photo again is already stored, which is fine. A new picture with that name must be confirmed.
  await page.getByRole('link', { name: 'Upload' }).click();
  await check(page, csv(row('SAR-901', '1499')), [await photo()]);
  await expect(page.getByRole('heading', { name: /nothing to publish/ })).toBeVisible();
  await check(page, csv(row('SAR-901', '1499')), [await photo('test-1.png', 'splash-mark.png')]);
  await expect(page.getByText('SAR-902, which is not in your file')).toBeVisible();
  await expect(publish(page)).toBeDisabled();
  await page.getByLabel('I have checked these').check();
  await publish(page).click();
  await expect(published(page)).toBeVisible();
  expect((await publicProduct('SAR-902'))!.images[0].large).not.toBe(product!.images[0].large);
});

test('a retry after a lost connection publishes only once', async ({ page }) => {
  await check(page, csv(row('SAR-901', '1499')), [await photo()]);
  await expect(publish(page)).toBeVisible();
  await page.route('**/rpc/admin_apply_import', async (route) => {
    await route.fetch(); // it reaches the server, but the answer is lost
    await route.abort();
  }, { times: 1 });
  await publish(page).click();
  await expect(page.getByRole('alert')).toContainText('Press Publish again');
  expect((await publicProduct('SAR-901'))?.price).toBe(1499);
  await publish(page).click();
  await expect(published(page)).toContainText('1 new product and');
  expect(await sql('select added_count from public.import_history')).toHaveLength(1);
  expect(await sql(`select row_version from public.products where code = 'SAR-901'`)).toEqual([{ row_version: 1 }]);
});

test('a changed price is shown before publishing, and a quick edit is not undone silently', async ({ page }) => {
  await check(page, csv(row('SAR-901', '1499')), [await photo()]);
  await publish(page).click();
  await expect(published(page)).toBeVisible();

  await check(page, csv(row('SAR-901', '1299')));
  await expect(page.getByText('₹1,499')).toBeVisible();
  await expect(page.getByText('₹1,299')).toBeVisible();
  await expect(publish(page)).toHaveText('Publish 1 change');

  // Meanwhile it is marked sold out, so this preview is out of date.
  await page.getByRole('link', { name: 'Products' }).click();
  await page.getByRole('listitem', { name: /SAR-901/ }).getByRole('button', { name: 'Mark sold out' }).click();
  await expect(page.getByText('Test SAR-901 is now sold out.')).toBeVisible();
  await page.getByRole('link', { name: 'Upload' }).click();
  await publish(page).click();
  await expect(page.getByRole('alert')).toContainText('Someone changed the catalog');

  await page.getByRole('button', { name: 'Check files' }).click();
  await expect(page.getByText('was changed on the Products page')).toBeVisible();
  await expectToFit(page, 'upload-preview');
  await page.getByLabel('I have checked these').check();
  await publish(page).click();
  await expect(published(page)).toBeVisible();
  expect(await publicProduct('SAR-901')).toMatchObject({ price: 1299, available: true });
});

test('an exported catalog uploads again unchanged', async ({ page }) => {
  await check(page, csv(row('SAR-901', '1499'), row('SAR-902', '999')), [await photo()]);
  await publish(page).click();
  await expect(published(page)).toBeVisible();
  await sql(`delete from public.products where code = 'SAR-001'`); // the seeded row has no photo
  try {
    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download current catalog' }).click();
    const buffer = await readFile(await (await downloading).path());
    expect(buffer.toString()).toContain('சோதனை');
    await check(page, { name: 'export.csv', mimeType: 'text/csv', buffer });
    await expect(page.getByRole('heading', { name: /nothing to publish/ })).toBeVisible();
    await expect(publish(page)).toHaveCount(0);
  } finally {
    await sql(await readFile(new URL('../../supabase/seed.sql', import.meta.url), 'utf8'));
  }
});
