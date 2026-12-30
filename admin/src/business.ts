// The business details form: its fields and their rules. The database checks the same rules again.

export const numberFields = ['whatsapp_number', 'phone_number'] as const;
export const textFields = [
  'hours_en', 'hours_ta', 'location_en', 'location_ta',
  'delivery_en', 'delivery_ta', 'story_en', 'story_ta',
] as const;
export const templateFields = [
  'order_template_en', 'order_template_ta', 'enquiry_template_en', 'enquiry_template_ta',
] as const;

export type BusinessField =
  | (typeof numberFields)[number] | (typeof textFields)[number] | (typeof templateFields)[number];
/** The names are the same as the database columns. */
export type Business = Record<BusinessField, string>;
export type FieldErrors = Partial<Record<BusinessField, string>>;

export const placeholders = ['{name}', '{code}', '{price}', '{size}', '{colour}'];

/** The number the project started with. Orders sent to it reach nobody. */
export const isPlaceholderNumber = (business: Business) => business.whatsapp_number === '910000000000';

/** Tidies what was typed, and says how to fix each field that cannot be saved. */
export function checkBusiness(typed: Business): { details: Business; errors: FieldErrors } {
  const details = Object.fromEntries(
    Object.entries(typed).map(([field, value]) =>
      [field, value.replace(/\r\n?/g, '\n').trim().normalize('NFC')]),
  ) as Business;
  const errors: FieldErrors = {};

  for (const field of numberFields) {
    const digits = details[field].replace(/[\s()+-]/g, '');
    if (/^[0-9]{10}$/.test(digits)) {
      errors[field] = `Start with the country code, such as +91 ${details[field]}.`;
    } else if (!/^[1-9][0-9]{10,14}$/.test(digits)) {
      errors[field] = 'Write the full number with country code, such as +91 98765 43210.';
    } else {
      details[field] = field === 'phone_number' ? `+${digits}` : digits;
    }
  }
  for (const field of textFields) {
    if (!details[field]) errors[field] = 'This field is empty. Fill it in.';
  }
  for (const field of templateFields) {
    const unknown = (details[field].match(/\{[^{}]*\}/g) ?? []).find((p) => !placeholders.includes(p));
    if (!details[field]) {
      errors[field] = 'This field is empty. Fill it in.';
    } else if (unknown) {
      errors[field] = `${unknown} cannot be filled in. Use only ${placeholders.join(', ')}.`;
    } else if (!details[field].includes('{code}')) {
      errors[field] = 'Add {code}, so you know which product the customer means.';
    }
  }
  return { details, errors };
}
