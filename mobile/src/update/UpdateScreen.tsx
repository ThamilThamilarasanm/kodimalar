import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Business } from '../api/types';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { ContactButtons } from '../components/ContactButtons';
import { FlowerHeader } from '../components/FlowerHeader';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { useLanguage } from '../i18n/LanguageProvider';
import { color, flowerFor, space } from '../theme';
import { openLink } from '../utils/contact';

/** Shown instead of the shop when this version no longer works. The customer can still reach the shop. */
export function UpdateScreen({ address, business }: { address: string; business: Business | undefined }) {
  const { words } = useLanguage();
  const insets = useSafeAreaInsets();
  const [failed, setFailed] = useState(false);
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + space.lg }}
    >
      <FlowerHeader flower={flowerFor(null)} mixed>
        <View style={styles.language}><LanguageSwitch /></View>
        <Image source={require('../../assets/logo/splash-mark.png')} style={styles.mark} contentFit="contain" />
        <AppText variant="title" tone="primary" accessibilityRole="header">{words.updateTitle}</AppText>
      </FlowerHeader>
      <View style={styles.page}>
        <AppText>{words.updateNeeded}</AppText>
        {failed && (
          <AppText tone="error" accessibilityRole="alert">{words.linkFailed.replace('{link}', address)}</AppText>
        )}
        <Button label={words.updateNow} icon="download-outline" onPress={async () => setFailed(!(await openLink(address)))} />
        {business && <ContactButtons business={business} kind="secondary" />}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  page: { padding: space.md, gap: space.md },
  language: { alignItems: 'flex-end' },
  mark: { width: 96, height: 96 },
});
