import * as Application from 'expo-application';
import Storage from 'expo-sqlite/kv-store';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useCatalog } from '../catalog/CatalogProvider';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { useLanguage } from '../i18n/LanguageProvider';
import { color, radius, space } from '../theme';
import { openLink } from '../utils/contact';
import { checkVersion, updateAddress } from './versionCheck';

const storageKey = 'dismissedVersion';

function readDismissed(): string | null {
  try {
    return Storage.getItemSync(storageKey);
  } catch {
    return null;
  }
}

/** Closing it hides it for this version only. The next version may show it again. */
export function UpdateNotice() {
  const { release } = useCatalog();
  const { words } = useLanguage();
  const [dismissed, setDismissed] = useState(readDismissed);
  if (!release || checkVersion(Application.nativeApplicationVersion, release) !== 'available') return null;
  if (release.latestVersion === dismissed) return null;
  const dismiss = () => {
    setDismissed(release.latestVersion);
    Storage.setItem(storageKey, release.latestVersion).catch(() => undefined);
  };
  return (
    <View style={styles.notice}>
      <AppText accessibilityRole="alert">{words.updateAvailable}</AppText>
      <View style={styles.buttons}>
        <Button label={words.updateNow} onPress={() => void openLink(updateAddress(release))} />
        <Button kind="secondary" label={words.notNow} onPress={dismiss} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { gap: space.sm, padding: space.sm, borderRadius: radius.card, backgroundColor: color.tint },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
});
