import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { testCatalog } from '../api/testCatalog';
import type { Product } from '../api/types';
import type { CatalogState } from '../catalog/store';
import { LanguageProvider } from '../i18n/LanguageProvider';
import type { CatalogStackParams } from '../navigation/types';
import { ProductDetailsScreen } from './ProductDetailsScreen';

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true, default: { getItemSync: () => null, setItem: async () => undefined },
}));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'en' }] }));
jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));

let mockState: CatalogState;
const mockListeners = new Set<() => void>();
jest.mock('../catalog/CatalogProvider', () => ({
  useCatalog: () => jest.requireActual<typeof import('react')>('react').useSyncExternalStore(
    (listener) => {
      mockListeners.add(listener);
      return () => void mockListeners.delete(listener);
    },
    () => mockState,
  ),
}));
const refreshed = () => act(async () => mockListeners.forEach((listener) => listener()));
const openURL = jest.spyOn(Linking, 'openURL');

const base = testCatalog();
const kurti: Product = {
  ...base.products[0], code: 'KUR-001', name: { en: 'Kurti & Trousers', ta: null }, price: 1499, mrp: 1999,
  description: { en: 'Soft cotton', ta: null }, fabric: 'Cotton', care: null,
  sizes: ['M', 'L'], colours: ['Red', 'Blue'],
};
const catalogWith = (products: Product[]) => ({
  ...base, products,
  business: {
    ...base.business,
    orderTemplate: { en: 'Order: {name} ({code})\nSize: {size} | Colour: {colour}\nPrice: {price}', ta: null },
    enquiryTemplate: { en: 'When? {name} ({code})', ta: null },
  },
});

const Stack = createNativeStackNavigator<CatalogStackParams>();
const page = () => (
  <LanguageProvider>
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="ProductDetails" component={ProductDetailsScreen} initialParams={{ code: 'KUR-001' }} />
      </Stack.Navigator>
    </NavigationContainer>
  </LanguageProvider>
);
const show = (change: Partial<Product> = {}, offline = false) => {
  mockState = { catalog: catalogWith([{ ...kurti, ...change }]), phase: 'ready', refreshing: false, offline, release: null };
};
const open = (change?: Partial<Product>, offline?: boolean) => {
  show(change, offline);
  return render(page());
};
const order = () => fireEvent.press(screen.getByRole('button', { name: 'Order on WhatsApp' }));
const choose = (name: string) => fireEvent.press(screen.getByRole('radio', { name }));
const sent = () => new URL(openURL.mock.calls.at(-1)![0]).searchParams.get('text');

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = 'https://example.test';
  process.env.EXPO_PUBLIC_API_KEY = 'sb_publishable_test';
  openURL.mockReset().mockResolvedValue();
});

test('asks for what is missing, then sends the choices', async () => {
  await open();
  expect(screen.queryByText('Choose a size')).toBeNull();
  await order();
  expect(screen.getByText('Choose a size')).toBeTruthy();
  expect(screen.getByText('Choose a colour')).toBeTruthy();
  await choose('L');
  expect(screen.queryByText('Choose a size')).toBeNull();
  await order();
  expect(openURL).not.toHaveBeenCalled();
  await choose('Blue');
  await order();
  expect(sent()).toBe('Order: Kurti & Trousers (KUR-001)\nSize: L | Colour: Blue\nPrice: ₹1,499');
});

test('a single option needs no tap, and no options are left out', async () => {
  await open({ sizes: [], colours: ['Red'] });
  expect(screen.queryByText('Size')).toBeNull();
  await order();
  expect(sent()).toBe('Order: Kurti & Trousers (KUR-001)\nColour: Red\nPrice: ₹1,499');
});

test('asks again when a refresh removes the chosen size', async () => {
  await open({ colours: [] });
  await choose('L');
  show({ colours: [], sizes: ['S', 'M'] });
  await refreshed();
  await order();
  expect(openURL).not.toHaveBeenCalled();
  expect(screen.getByText('Choose a size')).toBeTruthy();
});

test('a sold-out product can be asked about without choosing', async () => {
  await open({ available: false });
  expect(screen.getByText('Sold out')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Ask about availability' }));
  expect(sent()).toBe('When? Kurti & Trousers (KUR-001)');
});

test('shows the facts it has and hides empty ones', async () => {
  await open();
  for (const text of ['Kurti & Trousers', 'KUR-001', '₹1,499', '₹1,999', 'Soft cotton', 'Fabric', 'Cotton']) {
    expect(screen.getByText(text)).toBeTruthy();
  }
  expect(screen.queryByText('Care')).toBeNull();
  expect(screen.queryByText(/confirmed on WhatsApp/)).toBeNull();
});

test('says so when a refresh removes the product', async () => {
  await open();
  mockState = { ...mockState, catalog: catalogWith([]) };
  await refreshed();
  expect(screen.getByText('This product is no longer in the shop.')).toBeTruthy();
});

test('offline, the price is to be confirmed', async () => {
  await open({}, true);
  expect(screen.getByText('Price and availability will be confirmed on WhatsApp.')).toBeTruthy();
});

test('gives the phone number when WhatsApp cannot open', async () => {
  openURL.mockRejectedValue(new Error('No app'));
  await open({ sizes: [], colours: [] });
  await order();
  expect(await screen.findByText('WhatsApp could not be opened. Please call +910000000000.')).toBeTruthy();
});

test('says which photo is showing', async () => {
  const image = kurti.images[0];
  await open({ images: [image, { ...image, thumb: 'b-thumb.webp', large: 'b-large.webp' }] });
  expect(screen.getByLabelText('Photo 1 of 2')).toBeTruthy();
});
