import type { Localized } from '../api/types';

export type Language = 'en' | 'ta';

const isLanguage = (value: unknown): value is Language => value === 'en' || value === 'ta';

/** The customer's own choice, then the phone's languages in order, then English. */
export function chooseLanguage(saved: string | null, phone: (string | null)[]): Language {
  return isLanguage(saved) ? saved : phone.find(isLanguage) ?? 'en';
}

/** English when there is no Tamil text. */
export const pick = (value: Localized, language: Language): string =>
  (language === 'ta' && value.ta?.trim() ? value.ta : value.en);
