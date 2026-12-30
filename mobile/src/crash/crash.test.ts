import * as Sentry from '@sentry/react-native';
import { startCrashReports } from './crashReports';
import { cleanEvent, removePersonal } from './privacy';

jest.mock('@sentry/react-native', () => ({ init: jest.fn() }));
const init = jest.mocked(Sentry.init);
const setDev = (value: boolean) => { (globalThis as { __DEV__?: boolean }).__DEV__ = value; };

beforeEach(() => {
  init.mockClear();
  process.env.EXPO_PUBLIC_SENTRY_DSN = 'https://key@example.test/1';
});
afterEach(() => setDev(true));

test('is off in development, and without an address', () => {
  startCrashReports();
  setDev(false);
  delete process.env.EXPO_PUBLIC_SENTRY_DSN;
  startCrashReports();
  expect(init).not.toHaveBeenCalled();
});

test('never records the screen, performance or history', () => {
  setDev(false);
  startCrashReports();
  const options = init.mock.calls[0][0]!;
  for (const name of Object.keys(options)) expect(name).not.toMatch(/replay|traces|profiles|integrations/i);
  expect(options).toMatchObject({
    maxBreadcrumbs: 0, attachScreenshot: false, enableAutoSessionTracking: false, enableAutoPerformanceTracing: false,
    enableLogs: false, enableMetrics: false, sendDefaultPii: false,
  });
  expect(options.beforeBreadcrumb!({ message: 'search' })).toBeNull();
  expect(options.beforeSend).toBe(cleanEvent);
});

test.each([
  ['Could not open https://wa.me/919876543210?text=Hello%20Kodimalar', 'Could not open [link]'],
  ['No app for tel:+919876543210 found', 'No app for [link] found'],
  ['Call +91 98765 43210 now', 'Call [number] now'],
  ['Sent to someone@example.test', 'Sent to [email]'],
  ["Cannot read property 'price' of undefined at line 1499", "Cannot read property 'price' of undefined at line 1499"],
])('%s', (text, expected) => {
  expect(removePersonal(text)).toBe(expected);
});

test('a report keeps the error and drops everything about the person', () => {
  const frames = [{ filename: 'app:///src/screens/CatalogScreen.tsx', lineno: 42 }];
  const cleaned = cleanEvent({
    type: undefined, release: 'com.kodimalar.app@1.2.0', message: 'https://wa.me/919876543210',
    user: { id: '1', ip_address: '203.0.113.7' }, request: { url: 'https://example.test' }, server_name: 'Priya phone',
    breadcrumbs: [{ message: 'searched for silk' }], extra: { search: 'silk' }, transaction: 'silk',
    contexts: { device: { model: 'Pixel', name: 'Priya phone' }, state: { state: { type: 'x', value: { search: 'silk' } } } },
    exception: { values: [{ type: 'Error', value: 'tel:+919876543210', stacktrace: { frames } }] },
  });
  expect(JSON.stringify(cleaned)).not.toMatch(/Priya|silk|98765|203\.0|example\.test/);
  expect(cleaned).toMatchObject({
    release: 'com.kodimalar.app@1.2.0', contexts: { device: { model: 'Pixel' } },
    exception: { values: [{ type: 'Error', value: '[link]', stacktrace: { frames } }] },
  });
});
