// Thin first version (task 1.3): proves that the phone can reach the catalog and WhatsApp.
// The real screens replace this in Phase 4.
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { getCatalog } from './src/api/client';
import type { Catalog, Product } from './src/api/types';

export default function App() {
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

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <StatusBar style="dark" />
      <Text style={styles.title}>Kodimalar</Text>
      <Text style={styles.text}>Grace in every thread</Text>
      {!catalog && !error && <ActivityIndicator size="large" accessibilityLabel="Loading" />}
      {error && (
        <View style={styles.block}>
          <Text style={styles.text}>{error}</Text>
          <Button label="Try again" onPress={load} />
        </View>
      )}
      {catalog?.products.map((product) => (
        <View key={product.code} style={styles.block}>
          <Text style={styles.text}>{product.name.en}</Text>
          <Text style={styles.text}>{product.name.ta}</Text>
          <Text style={styles.text}>₹{product.price}</Text>
          <Button label="Order via WhatsApp" onPress={() => order(product)} />
        </View>
      ))}
    </ScrollView>
  );
}

function Button({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.button}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, padding: 24, paddingTop: 72, gap: 24, backgroundColor: '#FBF8F3' },
  title: { fontSize: 28, color: '#7A1E3A' },
  block: { gap: 8 },
  text: { fontSize: 16, lineHeight: 26, color: '#2B1B20' },
  button: {
    minHeight: 52,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#7A1E3A',
  },
  buttonText: { fontSize: 16, color: '#FFFFFF' },
});
