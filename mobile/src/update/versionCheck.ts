import { isRecord } from '../api/checkCatalog';
import { compareVersions } from '../utils/version';

export type UpdateState = 'required' | 'available' | 'none';

const below = (installed: unknown, wanted: unknown) => (compareVersions(installed, wanted) ?? 0) < 0;

/** Bad or missing data never blocks a customer: it counts as no update. */
export function checkVersion(installed: string | null, release: unknown): UpdateState {
  if (!isRecord(release)) return 'none';
  if (below(installed, release.minVersion)) return 'required';
  return below(installed, release.latestVersion) ? 'available' : 'none';
}

const store = 'https://play.google.com/store/apps/details?id=com.kodimalar.app';

/** The store page, also when the address from the server is not usable. */
export const updateAddress = (release: unknown): string =>
  (isRecord(release) && typeof release.updateUrl === 'string' && release.updateUrl.startsWith('https://')
    ? release.updateUrl : store);
