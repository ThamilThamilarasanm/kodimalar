// All words the app itself shows. After a change, also update ta.ts and docs/TAMIL_REVIEW.md.
export const en = {
  brand: 'Kodimalar',
  tagline: 'Grace in every thread',
  loading: 'Loading',
  offlineNotice: 'You are offline. Showing the saved catalog.',
  unavailable: 'The catalog could not be loaded. Check your internet connection.',
  tryAgain: 'Try again',
  orderOnWhatsApp: 'Order on WhatsApp',
  whatsAppFailed: 'WhatsApp could not be opened. Please call {phone}.',
};

export type Words = Record<keyof typeof en, string>;
