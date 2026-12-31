import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Product } from '../api/types';
import { useLanguage } from '../i18n/LanguageProvider';
import { color, flowerFor, radius, space } from '../theme';
import { formatPrice } from '../utils/price';
import { AppText } from './AppText';
import { CategoryTag } from './CategoryTag';
import { ProductPhoto } from './ProductPhoto';

type Props = { product: Product; category?: string; width: number; onOpen: (code: string) => void };

export const ProductCard = memo(function ProductCard({ product, category, width, onOpen }: Props) {
  const { words, local } = useLanguage();
  const name = local(product.name);
  const flower = flowerFor(product.categoryKey);
  const price = formatPrice(product.price);
  const label = [name, price, ...(product.available ? [] : [words.soldOut])].join(', ');
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} onPress={() => onOpen(product.code)}
      style={({ pressed }) => [styles.card, { width }, pressed && styles.pressed]}
    >
      <View>
        <ProductPhoto name={product.images[0]?.thumb} faded={!product.available} flower={flower} />
        {!product.available && (
          <View style={styles.soldOut}><AppText variant="caption">{words.soldOut}</AppText></View>
        )}
      </View>
      <View style={styles.details}>
        {category && <CategoryTag name={category} flower={flower} />}
        <AppText numberOfLines={2}>{name}</AppText>
        <View style={styles.prices}>
          <AppText variant="price" tone="primary">{price}</AppText>
          {product.mrp !== null && product.mrp > product.price && (
            <AppText variant="caption" tone="textMuted" style={styles.mrp}>{formatPrice(product.mrp)}</AppText>
          )}
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden', borderWidth: 1, borderColor: color.line, borderRadius: radius.card,
    backgroundColor: color.surface,
  },
  pressed: { opacity: 0.8 },
  soldOut: {
    position: 'absolute', left: space.xs, bottom: space.xs, paddingHorizontal: space.sm,
    borderRadius: radius.pill, backgroundColor: color.surface,
  },
  details: { padding: space.sm, gap: space.xxs },
  prices: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: space.xs },
  mrp: { textDecorationLine: 'line-through' },
});
