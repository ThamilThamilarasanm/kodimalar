// Checks that the public API works and that everything else is closed.
// Run: npm run check:api   (reads API_URL and API_KEY from .env)

const url = process.env.API_URL?.replace(/\/+$/, '');
const key = process.env.API_KEY;

if (!url || !key) {
  console.error('Set API_URL and API_KEY in .env');
  process.exit(1);
}
if (!key.startsWith('sb_publishable_')) {
  console.error('API_KEY must be the publishable key. Never use a secret key here.');
  process.exit(1);
}

type Answer = { status: number; body: unknown };

async function call(path: string, method = 'GET', body = '{}'): Promise<Answer> {
  const response = await fetch(`${url}${path}`, {
    method,
    headers: { apikey: key!, 'Content-Type': 'application/json' },
    body: method === 'POST' ? body : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  const text = await response.text();
  try {
    return { status: response.status, body: JSON.parse(text) };
  } catch {
    return { status: response.status, body: text };
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function expect(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function getCatalog() {
  const { status, body } = await call('/rest/v1/rpc/get_catalog');
  expect(status === 200 && isRecord(body), `status ${status}`);
  return body;
}

const tables = [
  'categories', 'products', 'images', 'product_images', 'business_settings',
  'catalog_state', 'app_release', 'admin_users', 'import_history',
];

// Harmless even if one were open: the values are empty or name nothing that exists.
const adminCalls: [string, object][] = [
  ['admin_list_products', {}],
  ['admin_list_imports', {}],
  ['admin_quick_edit', { product_code: '', known_version: 0, new_price: 0, new_available: false }],
  ['admin_save_business', { details: {} }],
  ['admin_preview_import', { product_rows: [], photos: [] }],
  ['admin_apply_import', {
    import_id: null, csv_name: null, product_rows: [], photos: [],
    base_revision: null, confirmed: false,
  }],
];

const checks: [string, () => Promise<void>][] = [
  ['status and catalog have the same revision', async () => {
    const { status, body } = await call('/rest/v1/rpc/get_status');
    expect(status === 200 && isRecord(body), `status ${status}`);
    expect(isRecord(body.app) && typeof body.app.minVersion === 'string', 'app versions missing');
    expect(typeof body.revision === 'string', 'revision missing');
    expect(body.revision === (await getCatalog()).revision, 'revisions differ');
  }],
  ['catalog has the agreed format', async () => {
    const catalog = await getCatalog();
    expect(catalog.schema === 1, 'schema is not 1');
    expect(Array.isArray(catalog.categories) && catalog.categories.length > 0, 'no categories');
    expect(Array.isArray(catalog.products), 'products is not a list');
    for (const product of catalog.products as unknown[]) {
      expect(isRecord(product) && isRecord(product.name), 'bad product');
      expect(Number.isInteger(product.price), `${product.code}: price is not a whole number`);
      for (const field of ['sizes', 'colours', 'images']) {
        expect(Array.isArray(product[field]), `${product.code}: ${field} is not a list`);
      }
    }
    expect(isRecord(catalog.business), 'business details missing');
    expect(/^\d{11,15}$/.test(String(catalog.business.whatsappNumber)), 'bad WhatsApp number');
  }],
  ['Tamil text is intact', async () => {
    const categories = (await getCatalog()).categories as { name: { ta: string } }[];
    expect(categories.every((c) => /[\u0B80-\u0BFF]/.test(c.name.ta)), 'Tamil letters missing');
  }],
  ...tables.map((table): [string, () => Promise<void>] => [
    `table ${table} is closed`,
    async () => {
      const { status } = await call(`/rest/v1/${table}?select=*&limit=1`);
      expect(status === 401 || status === 403, `expected a refusal, got ${status}`);
    },
  ]),
  ...adminCalls.map(([name, values]): [string, () => Promise<void>] => [
    `visitors cannot run ${name}`,
    async () => {
      const { status } = await call(`/rest/v1/rpc/${name}`, 'POST', JSON.stringify(values));
      expect(status === 401 || status === 403, `expected a refusal, got ${status}`);
    },
  ]),
  ['public sign-up is off', async () => {
    const { status, body } = await call('/auth/v1/settings');
    expect(status === 200 && isRecord(body), `status ${status}`);
    expect(body.disable_signup === true, 'anyone can create an account');
  }],
];

const results = await Promise.allSettled(checks.map(([, run]) => run()));
results.forEach((result, i) => {
  const ok = result.status === 'fulfilled';
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${checks[i][0]}${ok ? '' : `: ${String(result.reason)}`}`);
});
const failed = results.filter((r) => r.status === 'rejected').length;
console.log(failed === 0 ? `All ${results.length} checks passed` : `${failed} checks failed`);
process.exitCode = failed === 0 ? 0 : 1;

export {};
