import { expect, test } from 'vitest';
import { checkBusiness, isPlaceholderNumber, type Business } from './business.ts';

const good: Business = {
  whatsapp_number: '910000000000', phone_number: '+910000000000',
  hours_en: '10 to 7', hours_ta: '10 முதல் 7', location_en: 'Tamil Nadu', location_ta: 'தமிழ்நாடு',
  delivery_en: 'Tamil Nadu', delivery_ta: 'தமிழ்நாடு', story_en: 'Story', story_ta: 'கதை',
  order_template_en: 'Order {name} ({code})\n{size} {colour} {price}', order_template_ta: 'ஆர்டர் {code}',
  enquiry_template_en: 'When? {code}', enquiry_template_ta: 'எப்போது? {code}',
};
const errors = (changes: Partial<Business>) => checkBusiness({ ...good, ...changes }).errors;

test('good details have no errors, and the starting number is recognised', () => {
  expect(checkBusiness(good)).toEqual({ details: good, errors: {} });
  expect(isPlaceholderNumber(good)).toBe(true);
});

test('numbers are tidied, however they are typed', () => {
  const { details } = checkBusiness({
    ...good, whatsapp_number: '+91 98765-43210', phone_number: ' 91 (98765) 43210 ',
  });
  expect(details.whatsapp_number).toBe('919876543210');
  expect(details.phone_number).toBe('+919876543210');
});

test('wrong numbers explain what to write', () => {
  expect(errors({ whatsapp_number: '9876543210' }).whatsapp_number).toMatch(/\+91 9876543210/);
  for (const number of ['', 'call me', '12345', '1234567890123456', '09876543210']) {
    expect(errors({ phone_number: number }).phone_number, number).toMatch(/country code/);
  }
});

test('messages need {code} and only known placeholders', () => {
  expect(errors({ order_template_en: '{code} {prise}' }).order_template_en).toMatch(/^\{prise\} cannot/);
  expect(errors({ enquiry_template_ta: '{name}' }).enquiry_template_ta).toMatch(/Add \{code\}/);
});

test('empty fields are all reported together', () => {
  expect(Object.keys(errors({ hours_ta: ' ', story_en: '', order_template_ta: '' })))
    .toEqual(['hours_ta', 'story_en', 'order_template_ta']);
});
