import { getLocales } from 'expo-localization';
import Storage from 'expo-sqlite/kv-store';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Localized } from '../api/types';
import { en, type Words } from './en';
import { chooseLanguage, pick, type Language } from './language';
import { ta } from './ta';

const storageKey = 'language';

/** Read before the first screen, so the app never opens in one language and jumps to the other. */
function firstLanguage(): Language {
  let saved: string | null = null;
  try {
    saved = Storage.getItemSync(storageKey);
  } catch {
    // Without a saved choice, the phone's language is used.
  }
  return chooseLanguage(saved, getLocales().map((locale) => locale.languageCode));
}

type Value = {
  language: Language;
  setLanguage: (language: Language) => void;
  words: Words;
  /** The text from the catalog in the chosen language. */
  local: (value: Localized) => string;
};
const LanguageContext = createContext<Value | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(firstLanguage);
  const value = useMemo<Value>(() => ({
    language,
    setLanguage: (next) => {
      setLanguage(next);
      Storage.setItem(storageKey, next).catch(() => undefined); // the choice still holds until the app closes
    },
    words: language === 'ta' ? ta : en,
    local: (text) => pick(text, language),
  }), [language]);
  return <LanguageContext value={value}>{children}</LanguageContext>;
}

export function useLanguage(): Value {
  const value = useContext(LanguageContext);
  if (!value) throw new Error('useLanguage needs a LanguageProvider around it');
  return value;
}
