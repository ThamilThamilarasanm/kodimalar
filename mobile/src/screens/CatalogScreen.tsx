import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCatalog } from '../catalog/CatalogProvider';
import { filterProducts } from '../catalog/filter';
import { AppText } from '../components/AppText';
import { CategoryRail } from '../components/CategoryRail';
import { FlowerHeader, flowerRoom } from '../components/FlowerHeader';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { Message } from '../components/Message';
import { Notice } from '../components/Notice';
import { ProductCard } from '../components/ProductCard';
import { SearchBox } from '../components/SearchBox';
import { useLanguage } from '../i18n/LanguageProvider';
import type { CatalogStackParams } from '../navigation/types';
import { UpdateNotice } from '../update/UpdateNotice';
import { color, flowerFor, flowers, productImageAspectRatio, radius, space } from '../theme';

export function CatalogScreen({ navigation }: NativeStackScreenProps<CatalogStackParams, 'Catalog'>) {
  const { catalog, phase, refreshing, offline, refresh } = useCatalog();
  const { words, local } = useLanguage();
  const insets = useSafeAreaInsets();
  const { width: screenWidth, fontScale } = useWindowDimensions();
  const [search, setSearch] = useState('');
  const [wanted, setWanted] = useState<string | null>(null);

  // A refresh can remove the chosen category.
  const category = catalog?.categories.some(({ key }) => key === wanted) ? wanted : null;
  const names = useMemo(
    () => new Map(catalog?.categories.map(({ key, name }) => [key, local(name)])),
    [catalog, local],
  );
  const products = useMemo(
    () => filterProducts(catalog?.products ?? [], category, search),
    [catalog, category, search],
  );
  // A fixed width, so a single card in the last row does not stretch.
  const cardWidth = Math.floor((screenWidth - 2 * space.md - space.sm) / 2);
  // On a small phone, a large headline would push the first prices off the screen.
  const headline = screenWidth < 380 ? 'title' : 'display';
  // Very large text moves below the flowers and needs the full width, or Tamil words are split.
  const headlineRoom = fontScale > 1.3 ? 0 : flowerRoom;
  const open = useCallback((code: string) => navigation.navigate('ProductDetails', { code }), [navigation]);

  const nothing = () => {
    if (!catalog) {
      return phase === 'starting' || refreshing
        ? <LoadingCards width={cardWidth} label={words.loading} />
        : <Message text={words.unavailable} action={{ label: words.tryAgain, onPress: () => void refresh() }} />;
    }
    if (search.trim() !== '') {
      return <Message text={words.noResults} action={{ label: words.clearSearch, onPress: () => setSearch('') }} />;
    }
    return category === null
      ? <Message text={words.emptyCatalog} />
      : <Message text={words.emptyCategory} action={{ label: words.showAll, onPress: () => setWanted(null) }} />;
  };

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={products} numColumns={2} columnWrapperStyle={styles.row}
      keyExtractor={(product) => product.code}
      renderItem={({ item }) => <ProductCard product={item} category={names.get(item.categoryKey)} width={cardWidth} onOpen={open} />}
      initialNumToRender={6} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
      refreshControl={(
        <RefreshControl
          refreshing={refreshing && catalog !== null} onRefresh={() => void refresh()}
          colors={[color.primary]} progressViewOffset={insets.top}
        />
      )}
      ListHeaderComponent={(
        <View style={styles.header}>
          <FlowerHeader flower={flowerFor(category)} mixed={category === null}>
            <View style={styles.top}>
              <View style={styles.brand}>
                <Image source={require('../../assets/logo/splash-mark.png')} style={styles.mark} contentFit="contain" />
                <AppText variant="title" tone="primary" accessibilityRole="header" style={styles.name}>{words.brand}</AppText>
              </View>
              <LanguageSwitch />
            </View>
            <AppText variant={headline} style={{ color: flowerFor(category).deep, paddingRight: headlineRoom }}>
              {(category !== null && names.get(category)) || words.tagline}
            </AppText>
            {catalog && <SearchBox text={search} onChange={setSearch} />}
          </FlowerHeader>
          <View style={styles.notices}>
            <UpdateNotice />
            {offline && catalog && <Notice icon="cloud-offline-outline" text={words.offlineNotice} />}
          </View>
          {catalog && (
            <CategoryRail
              categories={catalog.categories} products={catalog.products} chosen={category} onChoose={setWanted}
            />
          )}
        </View>
      )}
      ListEmptyComponent={nothing()}
    />
  );
}

function LoadingCards({ width, label }: { width: number; label: string }) {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} style={styles.loading}>
      {(['thamarai', 'samandhi', 'sanguPoo', 'marikozhundhu'] as const).map((name) => (
        <View key={name} style={[styles.loadingCard, { width, backgroundColor: flowers[name].soft }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  content: { paddingHorizontal: space.md, paddingBottom: space.lg, gap: space.sm },
  row: { gap: space.sm },
  header: { gap: space.xs, marginHorizontal: -space.md, paddingBottom: space.xxs }, // reaches the edges of the screen
  notices: { gap: space.xs, paddingHorizontal: space.md },
  top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.xs },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexShrink: 1 },
  mark: { width: 40, height: 40 },
  name: { flexShrink: 1 },
  loading: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  loadingCard: { aspectRatio: productImageAspectRatio, borderRadius: radius.card },
});
