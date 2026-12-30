import type { Catalog, Localized } from './types';

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isText = (value: unknown) => typeof value === 'string';
const isLocalized = (value: unknown): value is Localized =>
  isRecord(value) && isText(value.en) && (value.ta === null || isText(value.ta));
const isList = (value: unknown, check: (item: unknown) => boolean) => Array.isArray(value) && value.every(check);

const isImage = (value: unknown) => isRecord(value) && isText(value.thumb) && isText(value.large);
const isCategory = (value: unknown) => isRecord(value) && isText(value.key) && isLocalized(value.name);
const isProduct = (value: unknown) =>
  isRecord(value) && isText(value.code) && isText(value.categoryKey)
  && isLocalized(value.name) && isLocalized(value.description)
  && typeof value.price === 'number' && (value.mrp === null || typeof value.mrp === 'number')
  && typeof value.available === 'boolean'
  && isList(value.sizes, isText) && isList(value.colours, isText) && isList(value.images, isImage);

const businessTexts = ['hours', 'location', 'delivery', 'story', 'orderTemplate', 'enquiryTemplate'];

/** A broken catalog must never be saved: it would crash the app at every start. Extra fields are fine. */
export function isCatalog(value: unknown): value is Catalog {
  if (!isRecord(value) || value.schema !== 1 || !isText(value.revision) || !isRecord(value.business)) return false;
  const { business } = value;
  return isList(value.categories, isCategory) && isList(value.products, isProduct)
    && isText(business.whatsappNumber) && isText(business.phoneNumber)
    && businessTexts.every((name) => isLocalized(business[name]));
}
