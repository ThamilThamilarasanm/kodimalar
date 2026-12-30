import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { testCatalog } from '../api/testCatalog';
import type { Status } from '../api/types';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { UpdateGate } from './UpdateGate';
import { UpdateNotice } from './UpdateNotice';

const mockDisk = new Map<string, string>();
jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItemSync: (key: string) => mockDisk.get(key) ?? null,
    setItem: async (key: string, value: string) => void mockDisk.set(key, value),
  },
}));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'en' }] }));
jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.1.0' }));
jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));

let mockState: { release: Status['app'] | null; catalog: ReturnType<typeof testCatalog> | null };
jest.mock('../catalog/CatalogProvider', () => ({ useCatalog: () => mockState }));
const openURL = jest.spyOn(Linking, 'openURL');

const frame = { x: 0, y: 0, width: 360, height: 740 };
const open = (minVersion: string, latestVersion: string, catalog: typeof mockState.catalog = testCatalog()) => {
  mockState = { catalog, release: { minVersion, latestVersion, updateUrl: 'https://example.test/app' } };
  return render(
    <SafeAreaProvider initialMetrics={{ frame, insets: { top: 0, bottom: 0, left: 0, right: 0 } }}>
      <LanguageProvider><UpdateGate><UpdateNotice /><Text>The shop</Text></UpdateGate></LanguageProvider>
    </SafeAreaProvider>,
  );
};
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const notice = () => screen.queryByText('A new version of the app is ready.');

beforeEach(() => {
  mockDisk.clear();
  openURL.mockReset().mockResolvedValue();
});

test('a version that is too old shows only the update page, with ways to reach the shop', async () => {
  await open('1.2.0', '1.2.0');
  expect(screen.getByText('Please update the app')).toBeTruthy();
  expect(screen.queryByText('The shop')).toBeNull();
  await press('Update now');
  expect(openURL).toHaveBeenLastCalledWith('https://example.test/app');
  await press('Chat on WhatsApp');
  expect(openURL).toHaveBeenLastCalledWith('https://wa.me/910000000000');
  await press('Call us');
  expect(openURL).toHaveBeenLastCalledWith('tel:+910000000000');
});

test('the update page also works when no catalog could be read', async () => {
  await open('1.2.0', '1.2.0', null);
  expect(screen.getByRole('button', { name: 'Update now' })).toBeTruthy();
  expect(screen.queryByText('Call us')).toBeNull();
});

test('a newer version shows a notice that stays closed until the next version', async () => {
  const first = await open('1.0.0', '1.2.0');
  expect(notice()).toBeTruthy();
  expect(screen.getByText('The shop')).toBeTruthy();
  await press('Not now');
  expect(notice()).toBeNull();
  await first.unmount();

  const restarted = await open('1.0.0', '1.2.0');
  expect(notice()).toBeNull();
  await restarted.unmount();

  await open('1.0.0', '1.3.0');
  expect(notice()).toBeTruthy();
});

test('shows nothing when the app is current or the version text is broken', async () => {
  const current = await open('1.0.0', '1.1.0');
  expect(notice()).toBeNull();
  await current.unmount();
  await open('soon', 'later');
  expect(notice()).toBeNull();
  expect(screen.getByText('The shop')).toBeTruthy();
});
