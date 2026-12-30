import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useLanguage } from '../i18n/LanguageProvider';
import { color, radius, size, space, textStyles } from '../theme';

export function SearchBox({ text, onChange }: { text: string; onChange: (text: string) => void }) {
  const { words } = useLanguage();
  return (
    <View style={styles.box}>
      <Ionicons name="search-outline" size={size.icon} color={color.textMuted} />
      <TextInput
        value={text} onChangeText={onChange} accessibilityLabel={words.search}
        placeholder={words.search} placeholderTextColor={color.textMuted}
        autoCorrect={false} returnKeyType="search" style={styles.input}
      />
      {text !== '' && (
        <Pressable
          accessibilityRole="button" accessibilityLabel={words.clearSearch}
          onPress={() => onChange('')} style={styles.clear}
        >
          <Ionicons name="close-outline" size={size.icon} color={color.textMuted} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: size.button, paddingLeft: space.sm,
    borderWidth: 1, borderColor: color.textMuted, borderRadius: radius.control, backgroundColor: color.surface,
  },
  // No line height: Android would cut off or move the text while typing.
  input: { flex: 1, minHeight: size.touchMin, padding: 0, color: color.text, ...textStyles.body, lineHeight: undefined },
  clear: { width: size.touchMin, height: size.touchMin, alignItems: 'center', justifyContent: 'center' },
});
