import { Linking } from 'react-native';

/** False when no app could open the link. The screen then shows the phone number instead. */
export const openLink = (url: string): Promise<boolean> => Linking.openURL(url).then(() => true, () => false);

export const openWhatsApp = (number: string, message = '') => {
  const text = message && `?text=${encodeURIComponent(message)}`;
  return openLink(`https://wa.me/${number.replace(/\D/g, '')}${text}`);
};

export const callShop = (number: string) => openLink(`tel:${number}`);
