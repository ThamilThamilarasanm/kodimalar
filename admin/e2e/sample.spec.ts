// The sample catalog must always pass the real upload.
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  apiUrl, createUser, enterPassword, expect, expectToFit, resetCatalog, setUpApp, sql, test,
} from './helpers.ts';

const folder = new URL('../../sample-data/', import.meta.url);

test('the sample catalog uploads: 18 products, 17 of them public', async ({ page }) => {
  await resetCatalog();
  const admin = await createUser('admin');
  const photos = await readdir(new URL('images/', folder));
  const sources = await readFile(new URL('IMAGE_SOURCES.md', folder), 'utf8');
  for (const name of photos) expect(sources, name).toContain(`\`${name}\``);

  await page.goto('/');
  await enterPassword(page, admin);
  await setUpApp(page);
  await page.getByRole('link', { name: 'Upload' }).click();
  await page.getByLabel('Catalog file (CSV)').setInputFiles(fileURLToPath(new URL('products.csv', folder)));
  await page.getByLabel('New or changed photos')
    .setInputFiles(photos.map((name) => fileURLToPath(new URL(`images/${name}`, folder))));
  await page.getByRole('button', { name: 'Check files' }).click();
  // SAR-001 replaces the seeded test product.
  await expect(page.getByRole('heading', { name: /Ready: 17 new products, 1 changed/ })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('For your information')).toHaveCount(0); // no unused photo or column
  await page.getByRole('button', { name: 'Publish 18 changes' }).click();
  await expect(page.getByText(/^Published:/)).toBeVisible({ timeout: 30_000 });

  const response = await fetch(`${apiUrl}/rest/v1/rpc/get_catalog`, {
    headers: { apikey: process.env.VITE_API_KEY! },
  });
  const { products } = (await response.json()) as {
    products: { code: string; name: { en: string; ta: string | null }; available: boolean; mrp: number | null; images: unknown[] }[];
  };
  const find = (code: string) => products.find((p) => p.code === code)!;
  expect(products).toHaveLength(17);
  expect(find('NGT-003')).toBeUndefined();
  expect(find('CHU-003').available).toBe(false);
  expect(find('KUR-003').name.ta).toBeNull();
  expect(find('KUR-001').name.en).toContain('&');
  expect(find('BLO-003').mrp).toBeNull();
  expect(find('LEH-003').images).toHaveLength(2);
  expect(find('SAR-003').images).toEqual(find('BLO-002').images);

  await page.getByRole('link', { name: 'Products' }).click();
  await expect(page.getByText('18 of 18 products')).toBeVisible();
  await expectToFit(page, 'sample-products');

  // Put the seeded product back for the other tests.
  await sql('delete from public.products');
  await sql(await readFile(new URL('../../supabase/seed.sql', import.meta.url), 'utf8'));
});
