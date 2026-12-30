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
  shop: 'Shop',
  about: 'About us',
  product: 'Product',
  all: 'All',
  search: 'Search by name or code',
  clearSearch: 'Clear search',
  noResults: 'No products match your search.',
  emptyCategory: 'There is nothing in this category right now.',
  showAll: 'Show all products',
  emptyCatalog: 'New products are coming soon.',
  soldOut: 'Sold out',
  askAvailability: 'Ask about availability',
  productGone: 'This product is no longer in the shop.',
  back: 'Back to the shop',
};

export type Words = Record<keyof typeof en, string>;
