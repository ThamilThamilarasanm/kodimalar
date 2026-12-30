// Example data for tests only.
import type { Catalog } from './types';

const text = (en: string) => ({ en, ta: null });

export const testCatalog = (revision = 'r1'): Catalog => ({
  schema: 1,
  revision,
  categories: [{ key: 'sarees', name: { en: 'Sarees', ta: 'புடவைகள்' } }],
  products: [{
    code: 'SAR-001', categoryKey: 'sarees', name: { en: 'Cotton saree', ta: 'பருத்தி புடவை' },
    description: text(''), price: 1499, mrp: null, fabric: null, sizes: [], colours: ['Red'], care: null,
    available: true, images: [{ thumb: 'a-thumb.webp', large: 'a-large.webp', width: 900, height: 1200 }],
  }],
  business: {
    whatsappNumber: '910000000000', phoneNumber: '+910000000000', hours: text(''), location: text(''),
    delivery: text(''), story: text(''), orderTemplate: text('{name} ({code})'), enquiryTemplate: text('{code}'),
  },
});
