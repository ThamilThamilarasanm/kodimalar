import { checkVersion, updateAddress } from './versionCheck';

const release = (minVersion: unknown, latestVersion: unknown) => ({ minVersion, latestVersion, updateUrl: '' });

test.each([
  ['1.1.0', release('1.2.0', '1.3.0'), 'required'],
  ['1.9.0', release('1.10.0', '1.10.0'), 'required'],
  ['1.2.0', release('1.2.0', '1.3.0'), 'available'],
  ['1.3.0', release('1.2.0', '1.3.0'), 'none'],
  ['2.0.0', release('1.2.0', '1.3.0'), 'none'], // a tester with a newer app
  ['1.1.0', release('soon', '1.3.0'), 'available'],
  ['1.1.0', release('soon', 'later'), 'none'],
  ['1.1.0', release(null, undefined), 'none'],
  ['1.1.0', null, 'none'], ['1.1.0', undefined, 'none'], ['1.1.0', 'text', 'none'], ['1.1.0', [], 'none'],
  [null, release('9.0.0', '9.0.0'), 'none'], // the phone does not say which version this is
] as const)('%p with %p: %s', (installed, data, expected) => {
  expect(checkVersion(installed, data)).toBe(expected);
});

test('always has a safe address for the update', () => {
  const store = 'https://play.google.com/store/apps/details?id=com.kodimalar.app';
  expect(updateAddress({ updateUrl: 'https://example.test/app' })).toBe('https://example.test/app');
  for (const bad of [null, {}, { updateUrl: '' }, { updateUrl: 'javascript:alert(1)' }, { updateUrl: 5 }]) {
    expect(updateAddress(bad)).toBe(store);
  }
});
