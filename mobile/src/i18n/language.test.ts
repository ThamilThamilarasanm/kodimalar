/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';
import { en } from './en';
import { chooseLanguage, pick } from './language';
import { ta } from './ta';

test.each([
  ['ta', ['en'], 'ta'], ['en', ['ta'], 'en'], // the customer's choice wins
  [null, ['ta', 'en'], 'ta'], [null, ['hi', 'ta', 'en'], 'ta'], [null, ['en', 'ta'], 'en'],
  [null, ['hi'], 'en'], [null, [null], 'en'], ['fr', [], 'en'],
] as const)('saved %p and phone %p gives %s', (saved, phone, expected) => {
  expect(chooseLanguage(saved, [...phone])).toBe(expected);
});

test('uses English when there is no Tamil text', () => {
  expect(pick({ en: 'Saree', ta: 'புடவை' }, 'ta')).toBe('புடவை');
  expect(pick({ en: 'Saree', ta: 'புடவை' }, 'en')).toBe('Saree');
  expect(pick({ en: 'Saree', ta: null }, 'ta')).toBe('Saree');
  expect(pick({ en: 'Saree', ta: ' ' }, 'ta')).toBe('Saree');
});

const review = readFileSync(join(__dirname, '../../../docs/TAMIL_REVIEW.md'), 'utf8');
const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

test.each(Object.keys(en) as (keyof typeof en)[])('%s is translated and on the review list', (key) => {
  expect(ta[key]).toMatch(/[஀-௿]/);
  expect(placeholders(ta[key])).toEqual(placeholders(en[key]));
  expect(review).toContain(`| ${en[key]} | ${ta[key]} |`);
});
