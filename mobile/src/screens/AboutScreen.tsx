import * as Application from 'expo-application';
import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useCatalog } from '../catalog/CatalogProvider';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { ContactButtons } from '../components/ContactButtons';
import { FactCard } from '../components/FactCard';
import { FlowerHeader } from '../components/FlowerHeader';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { useLanguage } from '../i18n/LanguageProvider';
import { color, flowerFor, flowers, space } from '../theme';
import { openLink } from '../utils/contact';
import { TextStylesScreen } from './TextStylesScreen';

// The test buttons are never shown to customers.
const isPreview = Application.applicationId !== 'com.kodimalar.app';

/** The link must arrive as "[link]", which proves that private text is removed. */
const testCrash = () => {
  throw new Error('Test crash. Private link: https://wa.me/910000000000?text=private');
};

export function AboutScreen() {
  const { catalog } = useCatalog();
  const { words, local } = useLanguage();
  const [privacyFailed, setPrivacyFailed] = useState(false);
  const [showTextStyles, setShowTextStyles] = useState(false);
  const business = catalog?.business;
  // The page is written in task 5.5. Production builds refuse to start without its address.
  const privacyUrl = process.env.EXPO_PUBLIC_PRIVACY_URL;

  const facts = business ? [
    { title: words.hours, icon: 'time-outline', flower: flowers.samandhi, text: local(business.hours) },
    { title: words.location, icon: 'location-outline', flower: flowers.thamarai, text: local(business.location) },
    { title: words.delivery, icon: 'bicycle-outline', flower: flowers.sanguPoo, text: local(business.delivery) },
  ] as const : [];

  return (
    <ScrollView style={styles.screen}>
      <FlowerHeader flower={flowerFor(null)} mixed>
        <View style={styles.language}><LanguageSwitch /></View>
        <Image source={require('../../assets/logo/splash-mark.png')} style={styles.mark} contentFit="contain" />
        <View>
          <AppText variant="display" tone="primary" accessibilityRole="header">{words.brand}</AppText>
          <AppText>{words.tagline}</AppText>
        </View>
      </FlowerHeader>
      <View style={styles.page}>
        {business && (
          <>
            <AppText>{local(business.story)}</AppText>
            {facts.map((fact) => fact.text.trim() !== '' && <FactCard key={fact.title} {...fact} />)}
            <ContactButtons business={business} />
          </>
        )}
        {privacyUrl && (
          <Button
            kind="secondary" label={words.privacy} icon="document-text-outline"
            onPress={async () => setPrivacyFailed(!(await openLink(privacyUrl)))}
          />
        )}
        {privacyFailed && privacyUrl && (
          <AppText tone="error" accessibilityRole="alert">{words.linkFailed.replace('{link}', privacyUrl)}</AppText>
        )}
        <AppText variant="caption" tone="textMuted" style={styles.centred}>
          {words.version.replace('{version}', `${Application.nativeApplicationVersion} (${Application.nativeBuildVersion})`)}
        </AppText>
        {isPreview && (
          <Button
            kind="secondary" label={showTextStyles ? 'Hide text styles' : 'Show text styles (test)'}
            onPress={() => setShowTextStyles((shown) => !shown)}
          />
        )}
        {isPreview && <Button kind="secondary" label="Crash the app (test)" onPress={testCrash} />}
        {showTextStyles && <TextStylesScreen />}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  page: { padding: space.md, paddingBottom: space.lg, gap: space.md },
  language: { alignItems: 'flex-end' },
  mark: { width: 96, height: 96 },
  centred: { textAlign: 'center' },
});
