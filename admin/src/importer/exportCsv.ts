// Writes the catalog in the same format that readCsv reads. Rules are in section 5.8 of the plan.
import Papa from 'papaparse';
import type { Product } from '../supabase.ts';
import { protectCell, templateColumns } from './csv.ts';
import type { Category } from './rowSchema.ts';

const byteOrderMark = '\uFEFF'; // without it, Excel shows Tamil as nonsense

export function exportCsv(products: Product[], categories: Category[]): string {
  const yesNo = (value: boolean) => (value ? 'yes' : 'no');
  const rows = products.map((p) => [
    p.code, categories.find((c) => c.key === p.category)?.name ?? p.category,
    p.name_en, p.name_ta, p.description_en, p.description_ta,
    String(p.price), p.mrp === null ? null : String(p.mrp), p.fabric,
    p.sizes.join('|'), p.colours.join('|'), p.care, p.images.join('|'),
    yesNo(p.available), yesNo(p.active), String(p.row_version),
  ].map((cell) => protectCell(cell ?? '')));
  return byteOrderMark + Papa.unparse([[...templateColumns, 'row_version'], ...rows]);
}

export const templateCsv = byteOrderMark + Papa.unparse([
  [...templateColumns],
  [
    'SAR-101', 'Sarees', 'Maroon cotton saree', 'மெரூன் பருத்திப் புடவை',
    'Soft cotton saree with a woven border. Blouse piece included.',
    'நெய்த கரையுடன் மென்மையான பருத்திப் புடவை. பிளவுஸ் துணியுடன்.',
    '1499', '1899', 'Cotton', '', 'Maroon|Green', 'Hand wash separately in cold water',
    'sar-101-1.jpg|sar-101-2.jpg', 'yes', 'yes',
  ],
  [
    'KUR-101', 'Kurtis & Tops', 'Printed daily kurti', '',
    'Light printed kurti for everyday wear.', '',
    '699', '', 'Rayon', 'S|M|L|XL', 'Blue', '', 'kur-101-1.jpg', 'yes', 'yes',
  ],
]);

export function download(text: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
