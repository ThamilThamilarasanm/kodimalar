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

  return <CatalogProvider>{ready && <ProductList />}</CatalogProvider>;
}

function ProductList() {
  const { catalog, phase, refreshing, offline, refresh } = useCatalog();
  const [showTextStyles, setShowTextStyles] = useState(false);
  const [contactError, setContactError] = useState('');

  const order = async (product: Product) => {
    if (!catalog) return;
    const { whatsappNumber, phoneNumber, orderTemplate } = catalog.business;
    const message = buildOrderMessage(orderTemplate.en, {
      name: product.name.en, code: product.code, price: formatPrice(product.price),
    });
    const opened = await openWhatsApp(whatsappNumber, message);
    setContactError(opened ? '' : `Could not open WhatsApp. Please call ${phoneNumber}.`);
  };

  return (
    <ScrollView
      style={{ backgroundColor: color.background }}
      contentContainerStyle={styles.page}
      refreshControl={<RefreshControl refreshing={refreshing && catalog !== null} onRefresh={() => void refresh()} />}
    >
      <StatusBar style="dark" />
      <AppText variant="display" tone="primary">Kodimalar</AppText>
      <AppText>Grace in every thread</AppText>
      {isPreview && (
        <Button
          label={showTextStyles ? 'Hide text styles' : 'Show text styles (test)'}
          onPress={() => setShowTextStyles((shown) => !shown)}
        />
      )}
      {showTextStyles && <TextStylesScreen />}
      {offline && catalog && (
        <AppText accessibilityRole="alert">You are offline. Showing the saved catalog.</AppText>
      )}
      {contactError !== '' && <AppText tone="error" accessibilityRole="alert">{contactError}</AppText>}
      {!catalog && (phase === 'starting' || refreshing) && (
        <ActivityIndicator size="large" color={color.primary} accessibilityLabel="Loading" />
      )}
      {phase === 'unavailable' && !refreshing && (
        <View style={styles.block}>
          <AppText>The catalog could not be loaded. Check your internet connection.</AppText>
          <Button label="Try again" onPress={() => void refresh()} />
        </View>
      )}
      {catalog?.products.map((product) => (
        <View key={product.code} style={styles.block}>
          <AppText variant="label">{product.name.en}</AppText>
          {product.name.ta && <AppText>{product.name.ta}</AppText>}
          <AppText variant="price" tone="primary">{formatPrice(product.price)}</AppText>
          <Button label="Order via WhatsApp" onPress={() => void order(product)} />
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
  block: { gap: space.xs },
  button: {
    minHeight: size.button,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.primary,
  },
});
