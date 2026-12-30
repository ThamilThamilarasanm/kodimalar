// Thin first version (task 1.3): proves that the phone can reach the catalog and WhatsApp.
// The real screens replace this in Phase 4.
import * as Application from 'expo-application';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { getCatalog } from './src/api/client';
import type { Catalog, Product } from './src/api/types';
import { AppText } from './src/components/AppText';
import { TextStylesScreen } from './src/screens/TextStylesScreen';
import { color, fontFiles, radius, size, space } from './src/theme';

void SplashScreen.preventAutoHideAsync();

// The test page for text is never shown to customers.
const isPreview = Application.applicationId !== 'com.kodimalar.app';

export default function App() {
  const [fontsLoaded, fontError] = useFonts(fontFiles);
  const ready = fontsLoaded || fontError !== null; // without our fonts, the phone's own are used
  const [showTextStyles, setShowTextStyles] = useState(false);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setCatalog(await getCatalog());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  const order = async (product: Product) => {
    if (!catalog) return;
    const { whatsappNumber, phoneNumber } = catalog.business;
    const message = `Hello Kodimalar, I'd like to order:\n${product.name.en} (${product.code})`;
    try {
      await Linking.openURL(
        `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`,
      );
    } catch {
      setError(`Could not open WhatsApp. Please call ${phoneNumber}.`);
    }
  };

  if (!ready) return null;
  return (
    <ScrollView contentContainerStyle={styles.page}>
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
      {!catalog && !error && <ActivityIndicator size="large" accessibilityLabel="Loading" />}
      {error && (
        <View style={styles.block}>
          <AppText tone="error">{error}</AppText>
          <Button label="Try again" onPress={load} />
        </View>
      )}
      {catalog?.products.map((product) => (
        <View key={product.code} style={styles.block}>
          <AppText variant="label">{product.name.en}</AppText>
          {product.name.ta && <AppText>{product.name.ta}</AppText>}
          <AppText variant="price" tone="primary">₹{product.price}</AppText>
          <Button label="Order via WhatsApp" onPress={() => order(product)} />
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
  page: { flexGrow: 1, padding: space.md, paddingTop: 72, gap: space.lg, backgroundColor: color.background },
  block: { gap: space.xs },
  button: {
    minHeight: size.button,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.primary,
  },
});
