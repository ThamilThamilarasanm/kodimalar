import type { Product } from '../supabase.ts';

export const shows = ['All', 'Available', 'Sold out', 'Hidden'] as const;
export type Show = (typeof shows)[number];

const matchesShow = (product: Product, show: Show) => {
  switch (show) {
    case 'All': return true;
    case 'Available': return product.active && product.available;
    case 'Sold out': return product.active && !product.available;
    case 'Hidden': return !product.active;
  }
};

/** `keep` holds products edited under this filter, so they do not vanish while someone works. */
export function filterProducts(
  products: Product[], search: string, show: Show, keep: ReadonlySet<string>,
): Product[] {
  const words = search.toLowerCase().normalize('NFC').split(/\s+/).filter(Boolean);
  return products.filter((product) => {
    const text = `${product.code} ${product.name_en} ${product.name_ta ?? ''}`.toLowerCase();
    return words.every((word) => text.includes(word))
      && (matchesShow(product, show) || keep.has(product.code));
  });
}

/** Whole rupees only; null when the text is not a usable price. */
export function parsePrice(text: string): number | null {
  if (!/^\d{1,7}$/.test(text.trim())) return null;
  const price = Number(text);
  return price >= 1 && price <= 1_000_000 ? price : null;
}
