import Storage from 'expo-sqlite/kv-store';
import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { getCatalog, getStatus } from '../api/client';
import { createCatalogStore, type CatalogState } from './store';

const awayMs = 60_000;
const store = createCatalogStore({ getStatus, getCatalog }, Storage);

type Value = CatalogState & { refresh: () => Promise<void> };
const CatalogContext = createContext<Value | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(store.subscribe, store.getState);

  useEffect(() => {
    void store.start();
    let leftAt: number | null = null;
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'background') {
        leftAt = Date.now();
      } else if (next === 'active' && leftAt !== null) {
        if (Date.now() - leftAt > awayMs || store.getState().offline) void store.refresh();
        leftAt = null;
      }
    });
    return () => subscription.remove();
  }, []);

  return <CatalogContext value={{ ...state, refresh: store.refresh }}>{children}</CatalogContext>;
}

export function useCatalog(): Value {
  const value = useContext(CatalogContext);
  if (!value) throw new Error('useCatalog needs a CatalogProvider around it');
  return value;
}
