import { formatPrice } from './price';

test.each([
  [1, '₹1'], [999, '₹999'], [1499, '₹1,499'], [12500, '₹12,500'], [125000, '₹1,25,000'],
  [149900, '₹1,49,900'], [1000000, '₹10,00,000'], [10000000, '₹1,00,00,000'],
])('%d is written as %s', (rupees, text) => {
  expect(formatPrice(rupees)).toBe(text);
});
