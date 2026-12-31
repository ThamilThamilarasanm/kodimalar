import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { ComponentProps } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../components/AppText';
import { useLanguage } from '../i18n/LanguageProvider';
import { AboutScreen } from '../screens/AboutScreen';
import { CatalogScreen } from '../screens/CatalogScreen';
import { ProductDetailsScreen } from '../screens/ProductDetailsScreen';
import { color, radius, size, space, textStyles } from '../theme';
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

type IconName = ComponentProps<typeof Ionicons>['name'];

/** The open tab has a filled icon on a soft pill, so it does not depend on colour alone. */
const tabIcon = (open: IconName, closed: IconName) => (icon: { focused: boolean; color: string }) => (
  <View style={[styles.tabIcon, icon.focused && styles.openTab]}>
    <Ionicons name={icon.focused ? open : closed} size={size.icon} color={icon.color} />
  </View>
);

export function Navigation() {
  const { words } = useLanguage();
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  // Grows with the phone's font size, so labels are not cut off.
  const height = size.icon + 2 * space.xxs + textStyles.caption.lineHeight! * fontScale + 2 * space.xs + insets.bottom;
  return (
    <NavigationContainer theme={theme}>
      <Tabs.Navigator
        screenOptions={{
          headerShown: false, tabBarHideOnKeyboard: true, tabBarLabelPosition: 'below-icon',
          tabBarStyle: { height, paddingTop: space.xxs, paddingBottom: insets.bottom }, tabBarIconStyle: styles.tabIcon,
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
            tabBarIcon: tabIcon('shirt', 'shirt-outline'),
          }}
        />
        <Tabs.Screen
          name="About" component={AboutScreen}
          options={{
            title: words.about,
            tabBarIcon: tabIcon('flower', 'flower-outline'),
          }}
        />
      </Tabs.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabIcon: { width: 56, height: size.icon + 2 * space.xxs, alignItems: 'center', justifyContent: 'center' },
  openTab: { borderRadius: radius.pill, backgroundColor: color.tint },
});
