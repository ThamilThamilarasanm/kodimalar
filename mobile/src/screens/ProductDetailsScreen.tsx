// A simple page for now. Task 4.7 adds all photos and the choice of size and colour.
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useCatalog } from '../catalog/CatalogProvider';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { Message } from '../components/Message';
import { ProductPhoto } from '../components/ProductPhoto';
import { useLanguage } from '../i18n/LanguageProvider';
import type { CatalogStackParams } from '../navigation/types';
import { color, space } from '../theme';
import { openWhatsApp } from '../utils/contact';
import { buildOrderMessage } from '../utils/orderMessage';
import { formatPrice } from '../utils/price';

export function ProductDetailsScreen({ route, navigation }: NativeStackScreenProps<CatalogStackParams, 'ProductDetails'>) {
  const { catalog } = useCatalog();
  const { words, local } = useLanguage();
  const [contactFailed, setContactFailed] = useState(false);
  const product = catalog?.products.find(({ code }) => code === route.params.code);

  if (!catalog || !product) {
    return (
      <View style={styles.page}>
        <Message text={words.productGone} action={{ label: words.back, onPress: () => navigation.goBack() }} />
      </View>
    );
  }
  const { business } = catalog;
  const contact = async () => {
    const template = local(product.available ? business.orderTemplate : business.enquiryTemplate);
    const message = buildOrderMessage(template, {
      name: local(product.name), code: product.code, price: formatPrice(product.price),
    });
    setContactFailed(!(await openWhatsApp(business.whatsappNumber, message)));
  };
  const description = local(product.description);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.page}>
      <ProductPhoto name={product.images[0]?.large} faded={!product.available} />
      <AppText variant="title" accessibilityRole="header">{local(product.name)}</AppText>
      <AppText variant="caption" tone="textMuted">{product.code}</AppText>
      <AppText variant="price" tone="primary">{formatPrice(product.price)}</AppText>
      {!product.available && <AppText variant="label">{words.soldOut}</AppText>}
      {description !== '' && <AppText>{description}</AppText>}
      {contactFailed && (
        <AppText tone="error" accessibilityRole="alert">
          {words.whatsAppFailed.replace('{phone}', business.phoneNumber)}
        </AppText>
      )}
      <Button
        label={product.available ? words.orderOnWhatsApp : words.askAvailability}
        icon="logo-whatsapp" onPress={() => void contact()}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  page: { flexGrow: 1, padding: space.md, gap: space.sm, backgroundColor: color.background },
});
