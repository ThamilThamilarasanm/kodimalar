// Keeps the catalog on the phone, so the shop opens without internet. Rules are in task 4.3 of the plan.
import { isCatalog } from '../api/checkCatalog';
import type { Catalog, Status } from '../api/types';

export type CatalogState = {
  catalog: Catalog | null;
  phase: 'starting' | 'ready' | 'unavailable'; // unavailable: nothing saved, no connection
  refreshing: boolean;
  offline: boolean; // the last refresh failed
  release: Status['app'] | null; // which app versions still work; null until the server has answered
};

type Server = { getStatus(): Promise<Status>; getCatalog(): Promise<Catalog> };
type Storage = { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void> };

export const storageKey = 'catalog';

export function createCatalogStore(server: Server, storage: Storage) {
  let state: CatalogState = { catalog: null, phase: 'starting', refreshing: false, offline: false, release: null };
  let running: Promise<void> | null = null;
  let started: Promise<void> | null = null;
  const listeners = new Set<() => void>();

  const update = (change: Partial<CatalogState>) => {
    state = { ...state, ...change };
    listeners.forEach((listener) => listener());
  };

  const readSaved = async (): Promise<Catalog | null> => {
    try {
      const saved: unknown = JSON.parse((await storage.getItem(storageKey)) ?? 'null');
      return isCatalog(saved) ? saved : null;
    } catch {
      return null; // damaged: download it again
    }
  };

  const download = async () => {
    update({ refreshing: true });
    try {
      const { revision, app } = await server.getStatus();
      // Before the download: a very old app may not understand the new catalog, but must say so.
      update({ release: app ?? null });
      if (state.catalog?.revision !== revision) {
        const catalog = await server.getCatalog(); // refuses anything that is not a complete catalog
        // With a full phone the new catalog still shows; only saving it has to wait.
        await storage.setItem(storageKey, JSON.stringify(catalog)).catch(() => undefined);
        update({ catalog });
      }
      update({ phase: 'ready', refreshing: false, offline: false });
    } catch {
      // Never touch the saved catalog here. An old catalog is better than an empty shop.
      update({ phase: state.catalog ? 'ready' : 'unavailable', refreshing: false, offline: true });
    }
  };

  /** If a refresh is already running, this returns that one. */
  const refresh = (): Promise<void> => {
    running ??= download().finally(() => { running = null; });
    return running;
  };

  /** Shows the saved catalog at once, then looks for a newer one. */
  const start = (): Promise<void> => {
    started ??= (async () => {
      const catalog = await readSaved();
      if (catalog && !state.catalog) update({ catalog, phase: 'ready' });
      await refresh();
    })();
    return started;
  };

  return {
    start,
    refresh,
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
