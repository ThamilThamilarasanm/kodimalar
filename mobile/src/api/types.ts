// Agreed with the database functions get_status() and get_catalog().
// Fields may be added, but never removed or renamed: older apps stay installed.

export type Localized = { en: string; ta: string | null };

export type Status = {
  revision: string;
  app: { minVersion: string; latestVersion: string; updateUrl: string };
};

export type ProductImage = {
  thumb: string; // file name in the photos bucket
  large: string;
  width: number;
  height: number;
};

export type Product = {
  code: string;
  categoryKey: string;
  name: Localized;
  description: Localized;
  price: number; // whole rupees
  mrp: number | null;
  fabric: string | null;
  sizes: string[];
  colours: string[];
  care: string | null;
  available: boolean;
  images: ProductImage[];
};

export type Business = {
  whatsappNumber: string; // digits only
  phoneNumber: string; // + and digits
  hours: Localized;
  location: Localized;
  delivery: Localized;
  story: Localized;
  orderTemplate: Localized;
  enquiryTemplate: Localized;
};

export type Catalog = {
  schema: 1;
  revision: string;
  categories: { key: string; name: Localized }[];
  products: Product[];
  business: Business;
};
