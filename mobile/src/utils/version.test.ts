import { compareVersions } from './version';

test('compares numbers, not letters', () => {
  expect(compareVersions('1.10.0', '1.9.0')).toBeGreaterThan(0);
  expect(compareVersions('1.9.0', '1.10.0')).toBeLessThan(0);
  expect(compareVersions('2.0.0', '1.99.99')).toBeGreaterThan(0);
  expect(compareVersions('1.0', '1.0.0')).toBe(0);
});

test.each(['', 'abc', '1.0.0-beta', '1..0', ' 1.0', null, undefined, 1])('%p is not a version', (bad) => {
  expect(compareVersions(bad, '1.0.0')).toBeNull();
  expect(compareVersions('1.0.0', bad)).toBeNull();
});
