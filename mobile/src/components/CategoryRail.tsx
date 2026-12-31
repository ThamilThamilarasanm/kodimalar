import { Pressable, ScrollView, StyleSheet } from 'react-native';
import type { Catalog } from '../api/types';
import { useLanguage } from '../i18n/LanguageProvider';
import { color, radius, size, space } from '../theme';
import { AppText } from './AppText';

type Props = {
  categories: Catalog['categories'];
  chosen: string | null; // null means all
  onChoose: (key: string | null) => void;
};

export function CategoryChips({ categories, chosen, onChoose }: Props) {
  const { words, local } = useLanguage();
  const chips = [{ key: null, label: words.all }, ...categories.map(({ key, name }) => ({ key, label: local(name) }))];
  return (
    <ScrollView
      horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      style={styles.scroller} contentContainerStyle={styles.chips}
    >
      {chips.map(({ key, label }) => {
        const selected = key === chosen;
        return (
          <Pressable
            key={key ?? ''} accessibilityRole="button" accessibilityState={{ selected }}
            onPress={() => onChoose(key)} style={[styles.chip, selected && styles.selected]}
          >
            <AppText variant="label" tone={selected ? 'onPrimary' : 'text'}>{label}</AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroller: { marginHorizontal: -space.md }, // the chips scroll to the edge of the screen
  chips: { gap: space.xs, paddingHorizontal: space.md },
  chip: {
    justifyContent: 'center', minWidth: size.touchMin, minHeight: size.touchMin, paddingHorizontal: space.md,
    borderWidth: 1, borderColor: color.line, borderRadius: radius.pill, backgroundColor: color.surface,
  },
  selected: { borderColor: color.primary, backgroundColor: color.primary },
});
