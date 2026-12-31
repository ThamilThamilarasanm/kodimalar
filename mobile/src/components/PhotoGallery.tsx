import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import type { ProductImage } from '../api/types';
import { useLanguage } from '../i18n/LanguageProvider';
import { color, radius, space, type FlowerColors } from '../theme';
import { AppText } from './AppText';
import { ProductPhoto } from './ProductPhoto';

type Props = { images: ProductImage[]; width: number; faded: boolean; flower: FlowerColors };

/** Swipe sideways through the photos. Each one is downloaded only when it is needed. */
export function PhotoGallery({ images, width, faded, flower }: Props) {
  const { words } = useLanguage();
  const [seen, setSeen] = useState(0);
  const shown = Math.min(seen, images.length - 1); // a refresh can remove photos
  if (images.length === 0) return <ProductPhoto flower={flower} />;
  return (
    <View>
      <FlatList
        horizontal pagingEnabled showsHorizontalScrollIndicator={false}
        data={images} keyExtractor={(image, index) => `${index}-${image.large}`}
        initialNumToRender={1} maxToRenderPerBatch={1} windowSize={3}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        onScroll={({ nativeEvent }) => setSeen(Math.max(0, Math.round(nativeEvent.contentOffset.x / width)))}
        scrollEventThrottle={100}
        renderItem={({ item }) => (
          <View style={{ width }}><ProductPhoto name={item.large} small={item.thumb} faded={faded} flower={flower} /></View>
        )}
      />
      {images.length > 1 && (
        <View
          accessible style={styles.position}
          accessibilityLabel={words.photoPosition.replace('{number}', String(shown + 1)).replace('{total}', String(images.length))}
        >
          <AppText variant="caption">{shown + 1} / {images.length}</AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  position: {
    position: 'absolute', right: space.md, bottom: space.md, paddingHorizontal: space.sm,
    borderRadius: radius.pill, backgroundColor: color.surface,
  },
});
