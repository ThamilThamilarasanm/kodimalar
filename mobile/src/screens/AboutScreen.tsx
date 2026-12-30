import * as Application from 'expo-application';
import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCatalog } from '../catalog/CatalogProvider';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { useLanguage } from '../i18n/LanguageProvider';
import { color, space } from '../theme';
import { callShop, openLink, openWhatsApp } from '../utils/contact';
import { TextStylesScreen } from './TextStylesScreen';

// The test page for text is never shown to customers.
const isPreview = Application.applicationId !== 'com.kodimalar.app';

export function AboutScreen() {
  const { catalog } = useCatalog();
  const { words, local } = useLanguage();
  const insets = useSafeAreaInsets();
  const [problem, setProblem] = useState('');
  const [showTextStyles, setShowTextStyles] = useState(false);
  const business = catalog?.business;
  // The page is written in task 5.5. Production builds refuse to start without its address.
  const privacyUrl = process.env.EXPO_PUBLIC_PRIVACY_URL;

  const attempt = async (opening: Promise<boolean>, failed: string) => setProblem((await opening) ? '' : failed);
  const facts = business ? [
    { title: words.hours, text: local(business.hours) },
    { title: words.location, text: local(business.location) },
    { title: words.delivery, text: local(business.delivery) },
  ].filter(({ text }) => text.trim()) : [];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.page, { paddingTop: insets.top + space.sm }]}>
      <View style={styles.language}><LanguageSwitch /></View>
      <View style={styles.brand}>
        <Image source={require('../../assets/logo/splash-mark.png')} style={styles.mark} contentFit="contain" />
        <AppText variant="display" tone="primary" accessibilityRole="header" style={styles.centred}>{words.brand}</AppText>
        <AppText style={styles.centred}>{words.tagline}</AppText>
      </View>
      {business && (
        <>
          <AppText>{local(business.story)}</AppText>
          {facts.map(({ title, text }) => (
            <View key={title}>
              <AppText variant="section" accessibilityRole="header">{title}</AppText>
              <AppText>{text}</AppText>
            </View>
          ))}
          {problem !== '' && <AppText tone="error" accessibilityRole="alert">{problem}</AppText>}
          <Button
            label={words.chatOnWhatsApp} icon="logo-whatsapp"
            onPress={() => void attempt(
              openWhatsApp(business.whatsappNumber),
              words.whatsAppFailed.replace('{phone}', business.phoneNumber),
            )}
          />
          <Button
            kind="secondary" label={words.callUs} icon="call-outline"
            onPress={() => void attempt(
              callShop(business.phoneNumber),
              words.callFailed.replace('{phone}', business.phoneNumber),
            )}
          />
        </>
      )}
      {privacyUrl && (
        <Button
          kind="secondary" label={words.privacy} icon="document-text-outline"
          onPress={() => void attempt(openLink(privacyUrl), words.linkFailed.replace('{link}', privacyUrl))}
        />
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
      {showTextStyles && <TextStylesScreen />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  page: { padding: space.md, paddingBottom: space.lg, gap: space.md },
  language: { alignItems: 'flex-end' },
  brand: { alignItems: 'center' },
  mark: { width: 96, height: 96 },
  centred: { textAlign: 'center' },
});
