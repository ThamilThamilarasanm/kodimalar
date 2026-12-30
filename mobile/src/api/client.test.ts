import { ApiError, getCatalog, getStatus } from './client';
import { testCatalog } from './testCatalog';

const catalog = testCatalog();

const respond = (body: string, status = 200) =>
  jest.fn(async () => ({ ok: status < 400, status, text: async () => body }) as Response);

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = 'https://example.test/';
  process.env.EXPO_PUBLIC_API_KEY = 'sb_publishable_test';
});

afterEach(() => {
  jest.useRealTimers();
});

test('asks the right address with the key', async () => {
  const fetchMock = respond(JSON.stringify(catalog));
  globalThis.fetch = fetchMock;
  await expect(getCatalog()).resolves.toEqual(catalog);
  expect(fetchMock).toHaveBeenCalledWith(
    'https://example.test/rest/v1/rpc/get_catalog',
    expect.objectContaining({ headers: { apikey: 'sb_publishable_test' } }),
  );
});

test.each([
  ['a server error', respond('{}', 503), 'server'],
  ['a page instead of data', respond('<html></html>'), 'invalid'],
  ['an unknown schema', respond(JSON.stringify({ ...catalog, schema: 2 })), 'invalid'],
  ['a product without a price', respond(JSON.stringify({ ...catalog, products: [{ ...catalog.products[0], price: null }] })), 'invalid'],
  ['missing business details', respond(JSON.stringify({ ...catalog, business: {} })), 'invalid'],
  ['no connection', jest.fn().mockRejectedValue(new TypeError('Network failed')), 'network'],
])('reports %s', async (_name, fetchMock, kind) => {
  globalThis.fetch = fetchMock as typeof fetch;
  const error = await getCatalog().catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject({ kind });
});

test('rejects a status without a revision', async () => {
  globalThis.fetch = respond('{}');
  await expect(getStatus()).rejects.toMatchObject({ kind: 'invalid' });
});

test('gives up after 15 seconds', async () => {
  jest.useFakeTimers();
  globalThis.fetch = jest.fn(
    (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      }),
  ) as typeof fetch;
  const result = getStatus().catch((e: unknown) => e);
  await jest.advanceTimersByTimeAsync(15_000);
  await expect(result).resolves.toMatchObject({ kind: 'network' });
});
