import { buildOrderMessage } from './orderMessage';

const template = 'Hello Kodimalar!\n\n{name} ({code})\nSize: {size} | Colour: {colour}\nPrice: {price}';
const saree = { name: 'Silk saree', code: 'SAR-001', price: '₹1,499' };
const lines = (text: string) => text.split('\n');

test('fills in size and colour', () => {
  expect(buildOrderMessage(template, { ...saree, size: 'M', colour: 'Red' }))
    .toBe('Hello Kodimalar!\n\nSilk saree (SAR-001)\nSize: M | Colour: Red\nPrice: ₹1,499');
});

test('leaves out what the product does not have, and keeps empty lines', () => {
  expect(lines(buildOrderMessage(template, { ...saree, size: 'M' }))[3]).toBe('Size: M');
  expect(lines(buildOrderMessage(template, { ...saree, colour: 'Red' }))[3]).toBe('Colour: Red');
  expect(buildOrderMessage(template, saree)).toBe('Hello Kodimalar!\n\nSilk saree (SAR-001)\nPrice: ₹1,499');
});

test.each(['Kurti & Trousers', "cost $& $1 $' $$", '{price} {code}', 'Rose 🌹', 'பட்டுப் புடவை'])(
  'the name %s appears exactly as written', (name) => {
    expect(lines(buildOrderMessage(template, { ...saree, name }))[2]).toBe(`${name} (SAR-001)`);
  });

test('accepts Windows line endings', () => {
  expect(buildOrderMessage(template.replace(/\n/g, '\r\n'), saree)).toBe(buildOrderMessage(template, saree));
});

test('an unknown placeholder never shows program text', () => {
  expect(buildOrderMessage('{code}\n{constructor}', saree)).toBe('SAR-001');
});
