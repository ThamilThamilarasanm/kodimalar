// The real screens replace this list in tasks 4.5 to 4.8.
import * as Application from 'expo-application';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import type { Product } from './src/api/types';
import { CatalogProvider, useCatalog } from './src/catalog/CatalogProvider';
import { AppText } from './src/components/AppText';
import { LanguageSwitch } from './src/components/LanguageSwitch';
import { LanguageProvider, useLanguage } from './src/i18n/LanguageProvider';
import { TextStylesScreen } from './src/screens/TextStylesScreen';
import { color, fontFiles, radius, size, space } from './src/theme';
import { openWhatsApp } from './src/utils/contact';
import { buildOrderMessage } from './src/utils/orderMessage';
import { formatPrice } from './src/utils/price';

void SplashScreen.preventAutoHideAsync();

// The test page for text is never shown to customers.
const isPreview = Application.applicationId !== 'com.kodimalar.app';

export default function App() {
  const [fontsLoaded, fontError] = useFonts(fontFiles);
  const ready = fontsLoaded || fontError !== null; // without our fonts, the phone's own are used

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  return (
    <LanguageProvider>
      <CatalogProvider>{ready && <ProductList />}</CatalogProvider>
    </LanguageProvider>
  );
}

function ProductList() {
  const { catalog, phase, refreshing, offline, refresh } = useCatalog();
  const { words, local } = useLanguage();
  const [showTextStyles, setShowTextStyles] = useState(false);
  const [contactFailed, setContactFailed] = useState(false);

  const order = async (product: Product) => {
    if (!catalog) return;
    const { whatsappNumber, orderTemplate } = catalog.business;
    const message = buildOrderMessage(local(orderTemplate), {
      name: local(product.name), code: product.code, price: formatPrice(product.price),
    });
    setContactFailed(!(await openWhatsApp(whatsappNumber, message)));
  };

  return (
    <ScrollView
      style={{ backgroundColor: color.background }}
      contentContainerStyle={styles.page}
      refreshControl={<RefreshControl refreshing={refreshing && catalog !== null} onRefresh={() => void refresh()} />}
    >
      <StatusBar style="dark" />
      <View style={styles.header}>
        <AppText variant="display" tone="primary" style={styles.brand}>{words.brand}</AppText>
        <LanguageSwitch />
      </View>
      <AppText>{words.tagline}</AppText>
      {isPreview && (
        <Button
          label={showTextStyles ? 'Hide text styles' : 'Show text styles (test)'}
          onPress={() => setShowTextStyles((shown) => !shown)}
        />
      )}
      {showTextStyles && <TextStylesScreen />}
      {offline && catalog && (
        <AppText accessibilityRole="alert">{words.offlineNotice}</AppText>
      )}
      {contactFailed && catalog && (
        <AppText tone="error" accessibilityRole="alert">
          {words.whatsAppFailed.replace('{phone}', catalog.business.phoneNumber)}
        </AppText>
      )}
      {!catalog && (phase === 'starting' || refreshing) && (
        <ActivityIndicator size="large" color={color.primary} accessibilityLabel={words.loading} />
      )}
      {phase === 'unavailable' && !refreshing && (
        <View style={styles.block}>
          <AppText>{words.unavailable}</AppText>
          <Button label={words.tryAgain} onPress={() => void refresh()} />
        </View>
      )}
      {catalog?.products.map((product) => (
        <View key={product.code} style={styles.block}>
          <AppText variant="label">{local(product.name)}</AppText>
          <AppText variant="price" tone="primary">{formatPrice(product.price)}</AppText>
          <Button label={words.orderOnWhatsApp} onPress={() => void order(product)} />
        </View>
      ))}
    </ScrollView>
  );
}

function Button({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.button}>
      <AppText variant="label" tone="onPrimary">{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, padding: space.md, paddingTop: 72, gap: space.lg },
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  brand: { flexGrow: 1 },
  block: { gap: space.xs },
  button: {
    minHeight: size.button,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.primary,
  },
});
