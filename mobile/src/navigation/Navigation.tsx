import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../components/AppText';
import { useLanguage } from '../i18n/LanguageProvider';
import { AboutScreen } from '../screens/AboutScreen';
import { CatalogScreen } from '../screens/CatalogScreen';
import { ProductDetailsScreen } from '../screens/ProductDetailsScreen';
import { color, size, space, textStyles } from '../theme';
import type { CatalogStackParams, TabParams } from './types';

const Stack = createNativeStackNavigator<CatalogStackParams>();
const Tabs = createBottomTabNavigator<TabParams>();

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: color.primary, background: color.background, card: color.surface, text: color.text, border: color.line,
  },
};

function CatalogStack() {
  const { words } = useLanguage();
  return (
    <Stack.Navigator
      screenOptions={{
        headerTintColor: color.primary, headerShadowVisible: false,
        headerStyle: { backgroundColor: color.background },
        headerTitleStyle: { fontFamily: textStyles.section.fontFamily, fontSize: textStyles.section.fontSize },
      }}
    >
      <Stack.Screen name="Catalog" component={CatalogScreen} options={{ headerShown: false }} />
      <Stack.Screen name="ProductDetails" component={ProductDetailsScreen} options={{ title: words.product }} />
    </Stack.Navigator>
  );
}

export function Navigation() {
  const { words } = useLanguage();
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  // Grows with the phone's font size, so labels are not cut off.
  const height = size.icon + textStyles.caption.lineHeight! * fontScale + 2 * space.xs + insets.bottom;
  return (
    <NavigationContainer theme={theme}>
      <Tabs.Navigator
        screenOptions={{
          headerShown: false, tabBarHideOnKeyboard: true, tabBarLabelPosition: 'below-icon',
          tabBarStyle: { height, paddingTop: space.xxs, paddingBottom: insets.bottom },
          tabBarActiveTintColor: color.primary, tabBarInactiveTintColor: color.textMuted,
          tabBarLabel: ({ focused, children }) => (
            <AppText variant="caption" tone={focused ? 'primary' : 'textMuted'} numberOfLines={1}>{children}</AppText>
          ),
        }}
      >
        <Tabs.Screen
          name="CatalogTab" component={CatalogStack}
          options={{
            title: words.shop,
            tabBarIcon: (icon) => <Ionicons name={icon.focused ? 'shirt' : 'shirt-outline'} size={size.icon} color={icon.color} />,
          }}
        />
        <Tabs.Screen
          name="About" component={AboutScreen}
          options={{
            title: words.about,
            tabBarIcon: (icon) => <Ionicons name={icon.focused ? 'flower' : 'flower-outline'} size={size.icon} color={icon.color} />,
          }}
        />
      </Tabs.Navigator>
    </NavigationContainer>
  );
}
