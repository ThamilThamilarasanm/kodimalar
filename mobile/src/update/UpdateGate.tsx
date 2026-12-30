import * as Application from 'expo-application';
import type { ReactNode } from 'react';
import { useCatalog } from '../catalog/CatalogProvider';
import { UpdateScreen } from './UpdateScreen';
import { checkVersion, updateAddress } from './versionCheck';

/** Shows the shop, unless this version is too old to work. */
export function UpdateGate({ children }: { children: ReactNode }) {
  const { release, catalog } = useCatalog();
  return checkVersion(Application.nativeApplicationVersion, release) === 'required'
    ? <UpdateScreen address={updateAddress(release)} business={catalog?.business} />
    : children;
}
