import { expect, test } from 'vitest';
import { ApiError, messageFor } from './errors.ts';

test('known codes become plain sentences', () => {
  expect(messageFor(new ApiError('PRODUCT_CHANGED'))).toMatch(/just changed/);
  expect(messageFor(Object.assign(new Error('x'), { code: 'invalid_credentials' }))).toMatch(/password/);
});

test('a lost connection during sign-in is explained', () => {
  const error = Object.assign(new Error('Failed to fetch'), { name: 'AuthRetryableFetchError' });
  expect(messageFor(error)).toMatch(/No connection/);
});

test('unknown errors never show technical text', () => {
  expect(messageFor(new Error('relation "x" does not exist'))).not.toMatch(/relation/);
  expect(messageFor(new ApiError('constructor'))).toMatch(/Something went wrong/);
});
