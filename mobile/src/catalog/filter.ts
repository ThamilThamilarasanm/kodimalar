import type { Product } from '../api/types';

const plain = (text: string) => text.normalize('NFC').toLowerCase();

/** Every word must appear in the code or a name. A null category means all of them. */
export function filterProducts(products: Product[], category: string | null, text: string): Product[] {
  const words = plain(text).split(/\s+/).filter(Boolean);
  return products.filter((product) => {
    if (category !== null && product.categoryKey !== category) return false;
    const searched = plain(`${product.code} ${product.name.en} ${product.name.ta ?? ''}`);
    return words.every((word) => searched.includes(word));
  });
}
