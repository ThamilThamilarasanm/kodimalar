// History, business details and the reminder about the placeholder number.
import {
  apiUrl, createUser, enterPassword, expect, expectToFit, resetCatalog, setUpApp, sql, test,
} from './helpers.ts';

let original: unknown;

test.beforeEach(async ({ page }) => {
  await resetCatalog();
  original = (await sql('select to_jsonb(b) as row from public.business_settings b'))[0].row;
  const admin = await createUser('admin');
  await page.goto('/');
  await enterPassword(page, admin);
  await setUpApp(page);
});

test.afterEach(async () => {
  await sql(`update public.business_settings b
    set whatsapp_number = o.whatsapp_number, phone_number = o.phone_number,
        hours_en = o.hours_en, order_template_en = o.order_template_en
    from jsonb_populate_record(null::public.business_settings, $1) o`, [JSON.stringify(original)]);
});

const publicBusiness = async () => {
  const response = await fetch(`${apiUrl}/rest/v1/rpc/get_catalog`, {
    headers: { apikey: process.env.VITE_API_KEY! },
  });
  return ((await response.json()) as {
    business: { whatsappNumber: string; hours: { en: string; ta: string }; orderTemplate: { en: string } };
  }).business;
};

test('business details are checked, keep what was typed, and reach the app', async ({ page }) => {
  const reminder = page.getByText('Orders cannot reach you yet');
  for (const name of ['Upload', 'History', 'Products']) {
    await page.getByRole('link', { name, exact: true }).click();
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    await expect(reminder).toBeVisible();
  }
  await page.getByRole('link', { name: 'Enter your number' }).click();

  const before = await publicBusiness();
  await page.getByLabel('Opening hours (English)').fill('9 am to 5 pm');
  await page.getByLabel('WhatsApp number for orders').fill('98765 43210');
  await page.getByLabel('Order message (English)').fill('I want {code} for {prise}');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('alert')).toContainText('Nothing was saved');
  await expect(page.getByText('{prise} cannot be filled in')).toBeVisible();
  await expect(page.getByText('Start with the country code')).toBeVisible();
  await expect(page.getByLabel('WhatsApp number for orders')).toBeFocused();
  await expect(page.getByLabel('Opening hours (English)')).toHaveValue('9 am to 5 pm');
  await expectToFit(page, 'business');
  const cutOff = await page.locator('textarea').evaluateAll((boxes) =>
    boxes.filter((box) => box.scrollHeight > box.clientHeight + 1).map((box) => box.id));
  expect(cutOff).toEqual([]);
  expect(await publicBusiness()).toEqual(before);

  await page.getByLabel('WhatsApp number for orders').fill('+91 98765 43210');
  await page.getByLabel('Order message (English)').fill('I want {code}\nPrice {price}');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved.')).toBeVisible();
  await expect(reminder).toHaveCount(0);
  const after = await publicBusiness();
  expect(after).toMatchObject({ whatsappNumber: '919876543210', orderTemplate: { en: 'I want {code}\nPrice {price}' } });
  expect(after.hours).toEqual({ en: '9 am to 5 pm', ta: before.hours.ta });
});

test('history lists uploads, newest first', async ({ page }) => {
  await page.getByRole('link', { name: 'History' }).click();
  await expect(page.getByText('Nothing has been uploaded yet.')).toBeVisible();
  await sql(`insert into public.import_history
    (id, admin_email, csv_file_name, added_count, changed_count, unchanged_count, created_at) values
    (gen_random_uuid(), 'admin@example.test', 'first.csv', 18, 0, 0, '2026-12-30T20:00:00Z'),
    (gen_random_uuid(), 'admin@example.test', 'second.csv', 0, 5, 13, '2026-12-31T04:00:00Z')`);
  await page.reload();
  const items = page.getByRole('main').getByRole('listitem');
  await expect(items).toHaveCount(2);
  await expect(items.first()).toContainText('second.csv');
  await expect(items.first()).toContainText('0 new, 5 changed, 13 unchanged');
  await expect(items.last()).toContainText('31 Dec 2026'); // already the next day in India
  await expectToFit(page, 'history');
});
