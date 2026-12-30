import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import type { Business, Product } from '../api/types';
import { useCatalog } from '../catalog/CatalogProvider';
import { currentChoice } from '../catalog/choice';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { Message } from '../components/Message';
import { OptionPicker } from '../components/OptionPicker';
import { PhotoGallery } from '../components/PhotoGallery';
import { useLanguage } from '../i18n/LanguageProvider';
import type { CatalogStackParams } from '../navigation/types';
import { color, space } from '../theme';
import { openWhatsApp } from '../utils/contact';
import { buildOrderMessage } from '../utils/orderMessage';
import { formatPrice } from '../utils/price';

export function ProductDetailsScreen({ route, navigation }: NativeStackScreenProps<CatalogStackParams, 'ProductDetails'>) {
  const { catalog, offline } = useCatalog();
  const { words } = useLanguage();
  const product = catalog?.products.find(({ code }) => code === route.params.code);
  if (!catalog || !product) {
    return (
      <View style={[styles.screen, styles.gone]}>
        <Message text={words.productGone} action={{ label: words.back, onPress: () => navigation.goBack() }} />
      </View>
    );
  }
  return <Details product={product} business={catalog.business} offline={offline} />;
}

function Details({ product, business, offline }: { product: Product; business: Business; offline: boolean }) {
  const { words, local } = useLanguage();
  const { width } = useWindowDimensions();
  const [tapped, setTapped] = useState<{ size?: string; colour?: string }>({});
  const [asked, setAsked] = useState(false); // Order was tapped, so say what is missing
  const [contactFailed, setContactFailed] = useState(false);
  const page = useRef<ScrollViewInstance>(null);
  const position = useRef({ details: 0, size: 0, colour: 0 });

  const size = currentChoice(product.sizes, tapped.size);
  const colour = currentChoice(product.colours, tapped.colour);
  const sizeMissing = product.sizes.length > 0 && size === undefined;
  const colourMissing = product.colours.length > 0 && colour === undefined;

  const contact = async () => {
    if (product.available && (sizeMissing || colourMissing)) {
      setAsked(true);
      const first = sizeMissing ? position.current.size : position.current.colour;
      page.current?.scrollTo({ y: position.current.details + first - space.md, animated: true });
      return;
    }
    const template = local(product.available ? business.orderTemplate : business.enquiryTemplate);
    const message = buildOrderMessage(template, {
      name: local(product.name), code: product.code, price: formatPrice(product.price), size, colour,
    });
    setContactFailed(!(await openWhatsApp(business.whatsappNumber, message)));
  };

  const needed = asked && product.available;
  const facts = [
    { title: words.description, text: local(product.description) },
    { title: words.fabric, text: product.fabric },
    { title: words.care, text: product.care },
  ].filter(({ text }) => text?.trim());

  return (
    <View style={styles.screen}>
      <ScrollView ref={page} style={styles.scroller}>
        <PhotoGallery images={product.images} width={width} faded={!product.available} />
        <View style={styles.details} onLayout={({ nativeEvent }) => { position.current.details = nativeEvent.layout.y; }}>
          <View>
            <AppText variant="title" accessibilityRole="header">{local(product.name)}</AppText>
            <AppText variant="caption" tone="textMuted">{product.code}</AppText>
          </View>
          <View>
            <View style={styles.prices}>
              <AppText variant="price" tone="primary">{formatPrice(product.price)}</AppText>
              {product.mrp !== null && product.mrp > product.price && (
                <AppText variant="caption" tone="textMuted">
                  {words.mrp} <AppText variant="caption" tone="textMuted" style={styles.mrp}>{formatPrice(product.mrp)}</AppText>
                </AppText>
              )}
            </View>
            {!product.available && <AppText variant="label">{words.soldOut}</AppText>}
            {offline && <AppText variant="caption">{words.confirmOnWhatsApp}</AppText>}
          </View>
          {product.sizes.length > 0 && (
            <View onLayout={({ nativeEvent }) => { position.current.size = nativeEvent.layout.y; }}>
              <OptionPicker
                title={words.size} options={product.sizes} chosen={size}
                onChoose={(option) => setTapped((old) => ({ ...old, size: option }))}
                problem={needed && sizeMissing ? words.chooseSize : undefined}
              />
            </View>
          )}
          {product.colours.length > 0 && (
            <View onLayout={({ nativeEvent }) => { position.current.colour = nativeEvent.layout.y; }}>
              <OptionPicker
                title={words.colour} options={product.colours} chosen={colour}
                onChoose={(option) => setTapped((old) => ({ ...old, colour: option }))}
                problem={needed && colourMissing ? words.chooseColour : undefined}
              />
            </View>
          )}
          {facts.map(({ title, text }) => (
            <View key={title}>
              <AppText variant="section" accessibilityRole="header">{title}</AppText>
              <AppText>{text}</AppText>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={styles.bar}>
        {contactFailed && (
          <AppText tone="error" accessibilityRole="alert">
            {words.whatsAppFailed.replace('{phone}', business.phoneNumber)}
          </AppText>
        )}
        <Button
          label={product.available ? words.orderOnWhatsApp : words.askAvailability}
          icon="logo-whatsapp" onPress={() => void contact()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  gone: { paddingHorizontal: space.md },
  scroller: { flex: 1 },
  details: { padding: space.md, paddingBottom: space.lg, gap: space.md },
  prices: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: space.xs },
  mrp: { textDecorationLine: 'line-through' },
  // Below the scrolling part, not on top of it, so it never covers the text.
  bar: {
    gap: space.xs, paddingHorizontal: space.md, paddingVertical: space.sm,
    borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.surface, elevation: 8,
  },
});
