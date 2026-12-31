import { Pressable, StyleSheet } from 'react-native';
import { useLanguage } from '../i18n/LanguageProvider';
import { color, radius, size, space } from '../theme';
import { AppText } from './AppText';

/** Named in the language it switches to, so people can find it when they cannot read the current one. */
export function LanguageSwitch() {
  const { language, setLanguage } = useLanguage();
  const next = language === 'en' ? 'ta' : 'en';
  return (
    <Pressable accessibilityRole="button" onPress={() => setLanguage(next)} style={styles.button}>
      <AppText variant="label" tone="primary">{next === 'ta' ? 'தமிழ்' : 'English'}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: size.touchMin, minHeight: size.touchMin, paddingHorizontal: space.md,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: color.primary, borderRadius: radius.pill, backgroundColor: color.surface,
  },
});
