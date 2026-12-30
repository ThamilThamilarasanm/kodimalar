import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { testCatalog } from '../api/testCatalog';
import type { Catalog } from '../api/types';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { AboutScreen } from './AboutScreen';

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true, default: { getItemSync: () => null, setItem: async () => undefined },
}));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'en' }] }));
jest.mock('expo-application', () => ({
  applicationId: 'com.kodimalar.app', nativeApplicationVersion: '1.1.0', nativeBuildVersion: '3',
}));
jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));

let mockCatalog: Catalog | null;
jest.mock('../catalog/CatalogProvider', () => ({ useCatalog: () => ({ catalog: mockCatalog }) }));
const openURL = jest.spyOn(Linking, 'openURL');

const frame = { x: 0, y: 0, width: 360, height: 740 };
const open = () => render(
  <SafeAreaProvider initialMetrics={{ frame, insets: { top: 0, bottom: 0, left: 0, right: 0 } }}>
    <LanguageProvider><AboutScreen /></LanguageProvider>
  </SafeAreaProvider>,
);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => {
  const catalog = testCatalog();
  mockCatalog = { ...catalog, business: { ...catalog.business, hours: { en: '10 am to 7 pm', ta: null } } };
  delete process.env.EXPO_PUBLIC_PRIVACY_URL;
  openURL.mockReset().mockResolvedValue();
});

test('shows the business details it has, and the app version', async () => {
  await open();
  expect(screen.getByText('10 am to 7 pm')).toBeTruthy();
  expect(screen.queryByText('Location')).toBeNull(); // empty in the test catalog
  expect(screen.getByText('Version 1.1.0 (3)')).toBeTruthy();
  expect(screen.queryByText(/test/)).toBeNull(); // customers never see the test page
});

test('opens a chat without a message, and a call', async () => {
  await open();
  await press('Chat on WhatsApp');
  expect(openURL).toHaveBeenLastCalledWith('https://wa.me/910000000000');
  await press('Call us');
  expect(openURL).toHaveBeenLastCalledWith('tel:+910000000000');
});

test('gives the number when a call cannot start', async () => {
  openURL.mockRejectedValue(new Error('No phone app'));
  await open();
  await press('Call us');
  expect(await screen.findByText('The call could not be started. Our number is +910000000000.')).toBeTruthy();
});

test('links to the privacy policy once it has an address', async () => {
  const first = await open();
  expect(screen.queryByText('Privacy policy')).toBeNull();
  await first.unmount();
  process.env.EXPO_PUBLIC_PRIVACY_URL = 'https://example.test/privacy';
  await open();
  await press('Privacy policy');
  expect(openURL).toHaveBeenLastCalledWith('https://example.test/privacy');
});

test('works before the first download', async () => {
  mockCatalog = null;
  await open();
  expect(screen.getByText('Kodimalar')).toBeTruthy();
  expect(screen.queryByText('Call us')).toBeNull();
});
