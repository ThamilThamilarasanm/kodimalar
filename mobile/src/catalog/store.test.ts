import { ApiError } from '../api/client';
import { testCatalog } from '../api/testCatalog';
import type { Status } from '../api/types';
import { createCatalogStore, storageKey } from './store';

const app = { minVersion: '1.0.0', latestVersion: '1.0.0', updateUrl: '' };

/** A phone and a server that live longer than one start of the app. */
function setUp(saved?: string) {
  const disk = new Map(saved === undefined ? [] : [[storageKey, saved]]);
  const storage = {
    getItem: jest.fn(async (key: string) => disk.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => void disk.set(key, value)),
  };
  let revision = 'r1';
  let failure: Error | null = null;
  const answer = async <T,>(value: () => T): Promise<T> => {
    if (failure) throw failure;
    return value();
  };
  const server = {
    getStatus: jest.fn((): Promise<Status> => answer(() => ({ revision, app }))),
    getCatalog: jest.fn(() => answer(() => testCatalog(revision))),
  };
  return {
    storage, server,
    savedRevision: () => (disk.has(storageKey) ? JSON.parse(disk.get(storageKey)!).revision : null),
    publish: (next: string) => { revision = next; },
    fail: (error: Error | null) => { failure = error; },
    open: () => createCatalogStore(server, storage),
  };
}
const offline = new ApiError('network', 'No connection');
const saved = JSON.stringify(testCatalog('r1'));

test('the first start online downloads and saves the catalog', async () => {
  const phone = setUp();
  const store = phone.open();
  expect(store.getState()).toMatchObject({ phase: 'starting', catalog: null });
  await store.start();
  expect(store.getState()).toEqual({
    catalog: testCatalog('r1'), phase: 'ready', refreshing: false, offline: false, release: app,
  });
  expect(phone.savedRevision()).toBe('r1');
});

test('the first start offline is unavailable, and trying again works', async () => {
  const phone = setUp();
  phone.fail(offline);
  const store = phone.open();
  await store.start();
  expect(store.getState()).toMatchObject({ phase: 'unavailable', catalog: null, offline: true, refreshing: false });
  phone.fail(null);
  await store.refresh();
  expect(store.getState()).toMatchObject({ phase: 'ready', offline: false });
});

test('the saved catalog shows before the server answers', async () => {
  const phone = setUp(saved);
  phone.server.getStatus.mockReturnValue(new Promise(() => undefined)); // a very slow server
  const store = phone.open();
  void store.start();
  await new Promise<void>((resolve) => { setTimeout(resolve, 0); });
  expect(store.getState()).toMatchObject({ phase: 'ready', refreshing: true, catalog: { revision: 'r1' } });
});

test('the same revision is not downloaded again', async () => {
  const phone = setUp(saved);
  await phone.open().start();
  expect(phone.server.getStatus).toHaveBeenCalledTimes(1);
  expect(phone.server.getCatalog).not.toHaveBeenCalled();
});

test('a new revision replaces the saved one', async () => {
  const phone = setUp(saved);
  phone.publish('r2');
  const store = phone.open();
  await store.start();
  expect(store.getState().catalog?.revision).toBe('r2');
  expect(phone.savedRevision()).toBe('r2');
});

test('restarting offline twice still has the catalog', async () => {
  const phone = setUp();
  await phone.open().start();
  phone.fail(offline);
  for (let restart = 1; restart <= 2; restart++) {
    const store = phone.open();
    await store.start();
    expect(store.getState()).toMatchObject({ phase: 'ready', offline: true, catalog: { revision: 'r1' } });
    expect(phone.savedRevision()).toBe('r1');
  }
});

test.each([
  ['a server error', new ApiError('server', 'Status 500')],
  ['an invalid response', new ApiError('invalid', 'Unexpected catalog format')],
])('%s keeps the catalog', async (_name, error) => {
  const phone = setUp(saved);
  phone.publish('r2');
  phone.server.getCatalog.mockRejectedValue(error); // the status works, the download does not
  const store = phone.open();
  await store.start();
  expect(store.getState()).toMatchObject({ phase: 'ready', offline: true, catalog: { revision: 'r1' } });
  expect(phone.savedRevision()).toBe('r1');
});

test.each([
  ['cut off', saved.slice(0, 200)],
  ['another schema', JSON.stringify({ ...testCatalog(), schema: 2 })],
  ['a broken product', JSON.stringify({ ...testCatalog(), products: [{ code: 'SAR-001' }] })],
  ['empty', ''],
])('a saved record that is %s is ignored and replaced', async (_name, record) => {
  const phone = setUp(record);
  const store = phone.open();
  await store.start();
  expect(store.getState()).toMatchObject({ phase: 'ready', catalog: { revision: 'r1' } });
  expect(phone.savedRevision()).toBe('r1');
});

test('two refreshes at the same time make one request', async () => {
  const phone = setUp(saved);
  const store = phone.open();
  await Promise.all([store.start(), store.start()]);
  expect(phone.server.getStatus).toHaveBeenCalledTimes(1);
  await Promise.all([store.refresh(), store.refresh()]);
  expect(phone.server.getStatus).toHaveBeenCalledTimes(2);
  await store.refresh();
  expect(phone.server.getStatus).toHaveBeenCalledTimes(3);
});

test('a phone that cannot save or read still shows the catalog', async () => {
  const phone = setUp();
  phone.storage.getItem.mockRejectedValue(new Error('disk'));
  phone.storage.setItem.mockRejectedValue(new Error('full'));
  const store = phone.open();
  await store.start();
  expect(store.getState()).toMatchObject({ phase: 'ready', offline: false, catalog: { revision: 'r1' } });
});

test('an app too old for the new catalog still learns that it must update', async () => {
  const phone = setUp();
  phone.server.getCatalog.mockRejectedValue(new ApiError('invalid', 'Unexpected catalog format'));
  const store = phone.open();
  await store.start();
  expect(store.getState()).toMatchObject({ phase: 'unavailable', release: app });
});

test('listeners hear about changes until they leave', async () => {
  const store = setUp().open();
  const listener = jest.fn();
  const leave = store.subscribe(listener);
  await store.start();
  const calls = listener.mock.calls.length;
  expect(calls).toBeGreaterThan(0);
  leave();
  await store.refresh();
  expect(listener).toHaveBeenCalledTimes(calls);
});
