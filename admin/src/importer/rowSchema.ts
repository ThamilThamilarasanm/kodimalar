// Checks every cell and turns rows into what the database expects. Rules are in section 5.4 of the plan.
import type { Column, CsvRow, Issue } from './csv.ts';

export type Category = { key: string; name: string };

export type ImportRow = {
  code: string; category: string; name_en: string; name_ta: string | null;
  description_en: string; description_ta: string | null;
  price: number; mrp: number | null; fabric: string | null;
  sizes: string[]; colours: string[]; care: string | null; images: string[];
  available: boolean; active: boolean; row_version: number | null;
};

const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const photoName = /^[a-z0-9][a-z0-9._-]*\.(jpg|jpeg|png|webp)$/;

/** `rows` is complete only when no issue is an error. `photos` holds lower-case names. */
export function checkRows(
  csvRows: CsvRow[], categories: Category[], photos: ReadonlySet<string>,
): { rows: ImportRow[]; issues: Issue[] } {
  const issues: Issue[] = [];
  const firstRow = new Map<string, number>();

  const rows = csvRows.map(({ row, cells }): ImportRow => {
    const fail = (column: Column, message: string) =>
      void issues.push({ level: 'error', row, column, message });

    const text = (column: Column, max: number): string | null => {
      const value = cells[column];
      if (value && [...value].length > max) {
        fail(column, `This text is too long. Shorten it to ${max.toLocaleString('en-IN')} characters or fewer.`);
      }
      return value;
    };
    const required = (column: Column, max: number): string => {
      const value = text(column, max);
      if (!value) fail(column, 'This cell is empty. Fill it in.');
      return value ?? '';
    };
    const tamil = (column: Column, max: number): string | null => {
      const value = text(column, max);
      if (value?.includes('??')) {
        fail(column, 'The Tamil text was lost when the file was saved. Type it again and save the file as "CSV UTF-8".');
      }
      return value;
    };
    const money = (column: 'price' | 'mrp'): number | null => {
      const value = cells[column];
      if (!value) return null;
      const amount = /^\d+(\.0{1,2})?$/.test(value) ? Number(value) : NaN;
      if (Number.isNaN(amount)) {
        fail(column, 'Write a whole number such as 1499, without ₹ or commas.');
      } else if (amount < 1 || amount > 1_000_000) {
        fail(column, 'Write an amount from 1 to 1000000.');
        return NaN; // already reported, so later checks skip it
      }
      return amount;
    };
    const list = (column: 'sizes' | 'colours' | 'images'): string[] => {
      const items = (cells[column] ?? '').split('|').map((item) => item.trim()).filter(Boolean);
      const lower = items.map((item) => item.toLowerCase());
      const repeated = items.find((_, i) => lower.indexOf(lower[i]) !== i);
      if (repeated) fail(column, `${repeated} is there twice. Remove one of them.`);
      if (column !== 'images' && items.length > 20) fail(column, 'Use at most 20 values, separated by |.');
      return items;
    };
    const yesNo = (column: 'available' | 'active'): boolean => {
      const value = cells[column]?.toLowerCase();
      if (value !== 'yes' && value !== 'no') fail(column, 'Write yes or no.');
      return value === 'yes';
    };

    const code = (cells.product_code ?? '').toUpperCase();
    if (!/^[A-Z]{3}-\d{3,5}$/.test(code)) {
      fail('product_code', 'Use three letters, a dash and 3 to 5 digits, such as SAR-001.');
    } else if (months.includes(code.slice(0, 3))) {
      fail('product_code', `Excel turns ${code} into a date. Choose another three-letter start.`);
    } else if (firstRow.has(code)) {
      fail('product_code', `${code} is also on row ${firstRow.get(code)}. Keep only one of them.`);
    } else {
      firstRow.set(code, row);
    }

    const wanted = cells.category?.toLowerCase();
    const category = categories.find((c) => c.key === wanted || c.name.toLowerCase() === wanted);
    if (!category) {
      const names = categories.map((c) => c.name).join(', ');
      fail('category', `${wanted ? `"${cells.category}" is not a category` : 'This cell is empty'}. Use one of: ${names}.`);
    }

    const price = money('price');
    if (price === null) fail('price', 'This cell is empty. Write a whole number such as 1499.');
    const mrp = money('mrp');
    if (price && mrp && mrp < price) {
      fail('mrp', `MRP ${mrp} is lower than the price ${price}. Correct one of them, or leave the MRP empty.`);
    }

    const images = list('images').map((name) => name.toLowerCase());
    if (images.length < 1) {
      fail('images', 'This product has no photo. Write the file name of its photo here, such as sar-001-1.jpg.');
    } else if (images.length > 8) {
      fail('images', 'Use at most 8 photo file names, separated by |.');
    }
    for (const name of images) {
      if (!photoName.test(name)) {
        fail('images', `${name} cannot be used. Rename the photo using only letters, numbers, dots, dashes and underscores, ending in .jpg, .jpeg, .png or .webp.`);
      } else if (!photos.has(name)) {
        fail('images', `${name} was not selected and has not been uploaded before. Add it in the photos box, together with the other photos, or correct the name.`);
      }
    }

    const version = cells.row_version;
    if (version && !/^\d{1,9}$/.test(version)) {
      fail('row_version', 'Leave this column as it was exported, or make the cell empty.');
    }

    return {
      code,
      category: category?.key ?? '',
      name_en: required('name_en', 120),
      name_ta: tamil('name_ta', 120),
      description_en: required('description_en', 2000),
      description_ta: tamil('description_ta', 2000),
      price: price ?? 0,
      mrp,
      fabric: text('fabric', 200),
      sizes: list('sizes'),
      colours: list('colours'),
      care: text('care', 500),
      images,
      available: yesNo('available'),
      active: yesNo('active'),
      row_version: version ? Number(version) : null,
    };
  });
  return { rows, issues };
}
