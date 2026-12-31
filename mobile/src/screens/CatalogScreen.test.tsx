import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { testCatalog } from '../api/testCatalog';
import type { Product } from '../api/types';
import type { CatalogState } from '../catalog/store';
import { LanguageProvider } from '../i18n/LanguageProvider';
import type { CatalogStackParams } from '../navigation/types';
import { CatalogScreen } from './CatalogScreen';
import { ProductDetailsScreen } from './ProductDetailsScreen';

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true, default: { getItemSync: () => null, setItem: async () => undefined },
}));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'en' }] }));
jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));

let mockState: CatalogState;
const mockRefresh = jest.fn(async () => undefined);
jest.mock('../catalog/CatalogProvider', () => ({ useCatalog: () => ({ ...mockState, refresh: mockRefresh }) }));

const base = testCatalog();
const saree = base.products[0];
const kurti: Product = {
  ...saree, code: 'KUR-001', categoryKey: 'kurtis', name: { en: 'White kurti', ta: null },
  price: 125000, mrp: 150000, available: false,
};
const catalog = {
  ...base, products: [saree, kurti],
  categories: [...base.categories, ...['Kurtis', 'Lehengas'].map((en) => ({ key: en.toLowerCase(), name: { en, ta: null } }))],
};

const Stack = createNativeStackNavigator<CatalogStackParams>();
const open = (change: Partial<CatalogState> = {}) => {
  mockState = { catalog, phase: 'ready', refreshing: false, offline: false, release: null, ...change };
  return render(
    <LanguageProvider>
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen name="Catalog" component={CatalogScreen} />
          <Stack.Screen name="ProductDetails" component={ProductDetailsScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </LanguageProvider>,
  );
};
const sareeCard = () => screen.queryByRole('button', { name: 'Cotton saree, ₹1,499' });
const kurtiCard = () => screen.queryByRole('button', { name: 'White kurti, ₹1,25,000, Sold out' });
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = 'https://example.test';
  process.env.EXPO_PUBLIC_API_KEY = 'sb_publishable_test';
  mockRefresh.mockClear();
});

test('each card reads out its name, price and whether it is sold out', async () => {
  await open();
  expect(sareeCard()).toBeTruthy();
  expect(kurtiCard()).toBeTruthy();
  expect(screen.getByText('₹1,50,000')).toBeTruthy(); // the higher MRP
});

test('search works inside the chosen category, and can be cleared', async () => {
  await open();
  await press('Sarees');
  expect(sareeCard()).toBeTruthy();
  expect(kurtiCard()).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('Search by name or code'), 'white');
  expect(screen.getByText('No products match your search.')).toBeTruthy();
  await press('All');
  expect(kurtiCard()).toBeTruthy();
  expect(sareeCard()).toBeNull();
  await press('Clear search');
  expect(sareeCard()).toBeTruthy();
});

test('the chosen category is marked and becomes the heading', async () => {
  await open();
  const category = () => screen.getByRole('button', { name: 'Lehengas' });
  expect(screen.getByText('Grace in every thread')).toBeTruthy();
  expect(category()).not.toBeSelected();
  await press('Lehengas');
  expect(category()).toBeSelected();
  expect(screen.getAllByText('Lehengas')).toHaveLength(2); // in the heading, and below its photo
  expect(screen.queryByText('Grace in every thread')).toBeNull();
});

test('an empty category offers all products', async () => {
  await open();
  await press('Lehengas');
  expect(screen.getByText('There is nothing in this category right now.')).toBeTruthy();
  await press('Show all products');
  expect(sareeCard()).toBeTruthy();
});

test('shows loading, an empty shop, and no connection with a way to retry', async () => {
  const first = await open({ catalog: null, phase: 'starting', refreshing: true });
  expect(screen.getByLabelText('Loading')).toBeTruthy();
  await first.unmount();

  const empty = await open({ catalog: { ...catalog, products: [] } });
  expect(screen.getByText('New products are coming soon.')).toBeTruthy();
  await empty.unmount();

  await open({ catalog: null, phase: 'unavailable', offline: true });
  await press('Try again');
  expect(mockRefresh).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(/Showing the saved catalog/)).toBeNull();
});

test('says when the saved catalog is shown offline', async () => {
  await open({ offline: true });
  expect(screen.getByText('You are offline. Showing the saved catalog.')).toBeTruthy();
  expect(sareeCard()).toBeTruthy();
});

test('a card opens its product', async () => {
  await open();
  await fireEvent.press(kurtiCard()!);
  expect(await screen.findByText('KUR-001')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Ask about availability' })).toBeTruthy();
});
