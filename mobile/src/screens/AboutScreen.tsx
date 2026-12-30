// A simple page for now. Task 4.8 adds the contact buttons, privacy link and app version.
import * as Application from 'expo-application';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCatalog } from '../catalog/CatalogProvider';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { useLanguage } from '../i18n/LanguageProvider';
import { color, space } from '../theme';
import { TextStylesScreen } from './TextStylesScreen';

// The test page for text is never shown to customers.
const isPreview = Application.applicationId !== 'com.kodimalar.app';

export function AboutScreen() {
  const { catalog } = useCatalog();
  const { words, local } = useLanguage();
  const insets = useSafeAreaInsets();
  const [showTextStyles, setShowTextStyles] = useState(false);
  const business = catalog?.business;
  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.page, { paddingTop: insets.top + space.md }]}>
      <AppText variant="display" tone="primary" accessibilityRole="header">{words.brand}</AppText>
      <AppText>{words.tagline}</AppText>
      {business && [business.story, business.hours, business.location, business.delivery].map(local)
        .filter((text) => text !== '').map((text) => <AppText key={text}>{text}</AppText>)}
      {isPreview && (
        <Button
          kind="secondary" label={showTextStyles ? 'Hide text styles' : 'Show text styles (test)'}
          onPress={() => setShowTextStyles((shown) => !shown)}
        />
      )}
      {showTextStyles && <TextStylesScreen />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  page: { padding: space.md, gap: space.md },
});
