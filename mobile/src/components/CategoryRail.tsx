import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { photoUrl } from '../api/client';
import type { Catalog } from '../api/types';
import { useLanguage } from '../i18n/LanguageProvider';
import { color, flowerFor, radius, size, space } from '../theme';
import { AppText } from './AppText';
import { Flower } from './Flower';

type Props = {
  categories: Catalog['categories'];
  products: Catalog['products'];
  chosen: string | null; // null means all
  onChoose: (key: string | null) => void;
};

/** A round photo for each category, from its newest product. Its flower shows when there is no photo. */
export function CategoryRail({ categories, products, chosen, onChoose }: Props) {
  const { words, local } = useLanguage();
  const tiles = [{ key: null, label: words.all }, ...categories.map(({ key, name }) => ({ key, label: local(name) }))];
  return (
    <ScrollView
      horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.rail}
    >
      {tiles.map(({ key, label }) => {
        const selected = key === chosen;
        const flower = flowerFor(key);
        const photo = products.find(({ categoryKey, images }) => categoryKey === key && images.length > 0)?.images[0].thumb;
        return (
          <Pressable
            key={key ?? ''} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }}
            onPress={() => onChoose(key)} style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
          >
            <View style={[styles.ring, { borderColor: selected ? flower.deep : flower.soft }]}>
              <View style={[styles.photo, { backgroundColor: flower.soft }]}>
                {photo === undefined
                  ? <Flower flower={flower} width={size.categoryPhoto * 0.7} />
                  : <Image source={photoUrl(photo)} cachePolicy="disk" contentFit="cover" transition={150} style={StyleSheet.absoluteFill} />}
              </View>
              {selected && (
                <View style={[styles.tick, { backgroundColor: flower.deep }]}>
                  <Ionicons name="checkmark" size={14} color={color.surface} />
                </View>
              )}
            </View>
            <AppText variant={selected ? 'captionStrong' : 'caption'} style={selected && { color: flower.deep }}>{label}</AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  rail: { gap: space.sm, paddingHorizontal: space.md },
  tile: { alignItems: 'center', minWidth: size.categoryPhoto + space.sm, gap: space.xxs },
  pressed: { opacity: 0.8 },
  ring: { padding: 3, borderWidth: 3, borderRadius: radius.pill },
  photo: {
    width: size.categoryPhoto, height: size.categoryPhoto, alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden', borderRadius: radius.pill,
  },
  tick: {
    position: 'absolute', right: -3, bottom: -3, padding: 3, borderWidth: 2, borderColor: color.background,
    borderRadius: radius.pill,
  },
});
