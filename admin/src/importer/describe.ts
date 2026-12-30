// Turns the database's comparison into words. The database sends codes and values only.
import type { Issue } from './csv.ts';
import type { Category } from './rowSchema.ts';

export type Change = { old: unknown; new: unknown };
export type Changes = Record<string, Change>;
export type DatabaseIssue = {
  level: 'error' | 'confirm';
  type: string;
  code?: string;
  category?: string | null;
  photos?: string[];
  photo?: string;
  codes?: string[];
  codes_not_in_file?: string[];
  quick_edited_at?: string;
  changes?: Changes;
};

const labels: Record<string, string> = {
  category: 'Category', name_en: 'Name (English)', name_ta: 'Name (Tamil)',
  description_en: 'Description (English)', description_ta: 'Description (Tamil)',
  price: 'Price', mrp: 'MRP', fabric: 'Fabric', sizes: 'Sizes', colours: 'Colours', care: 'Care',
  images: 'Photos', available: 'Available', active: 'Shown in the app',
};
const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
});

type StoredPhoto = { name: string; hash: string | null };
const photoList = (value: unknown) => value as StoredPhoto[];

function show(field: string, value: unknown, categories: Category[]): string {
  if (value === null || value === '' || (Array.isArray(value) && value.length === 0)) return '(empty)';
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (field === 'price' || field === 'mrp') return rupees.format(Number(value));
  if (field === 'category') return categories.find((c) => c.key === value)?.name ?? String(value);
  if (field === 'images') return photoList(value).map((photo) => photo.name).join(', ');
  return Array.isArray(value) ? value.join(', ') : String(value);
}

export function describeChanges(changes: Changes, categories: Category[]) {
  return Object.keys(labels).filter((field) => changes[field]).map((field) => {
    const before = show(field, changes[field].old, categories);
    let after = show(field, changes[field].new, categories);
    if (field === 'images') {
      const oldHashes = new Map(photoList(changes[field].old).map((p) => [p.name, p.hash]));
      const replaced = photoList(changes[field].new)
        .filter((p) => oldHashes.has(p.name) && oldHashes.get(p.name) !== p.hash)
        .map((p) => p.name);
      if (replaced.length > 0) after += ` (new picture for ${replaced.join(', ')})`;
    }
    return { label: labels[field], before, after };
  });
}

export function describeIssue(
  issue: DatabaseIssue, rowOf: ReadonlyMap<string, number>, categories: Category[],
): Issue {
  const code = issue.code ?? '';
  const say = (message: string, column: string | null = null): Issue =>
    ({ level: issue.level, row: rowOf.get(code) ?? null, column, message });
  const changes = describeChanges(issue.changes ?? {}, categories)
    .map((c) => `${c.label} from ${c.before} to ${c.after}`).join('; ');

  switch (issue.type) {
    case 'OLD_FILE':
      return say(`${code} changed after you downloaded this file. Publishing will change it: ${changes}.`);
    case 'UNDOES_QUICK_EDIT': {
      const day = new Date(issue.quick_edited_at ?? '').toLocaleDateString('en-IN', {
        day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata',
      });
      return say(`${code} was changed on the Products page on ${day}. Publishing will replace that: ${changes}.`);
    }
    case 'SHARED_PHOTO': {
      const outside = issue.codes_not_in_file ?? [];
      return say(outside.length > 0
        ? `The new ${issue.photo} will also change the picture of ${outside.join(', ')}, which is not in your file.`
        : `The new ${issue.photo} will change the picture of all these products: ${(issue.codes ?? []).join(', ')}.`);
    }
    case 'UNKNOWN_CATEGORY':
      return say('This category no longer exists. Reload the page and check the file again.', 'category');
    case 'PHOTO_UNKNOWN':
      return say(`These photos are no longer stored: ${(issue.photos ?? []).join(', ')}. Select them too.`, 'images');
    default:
      return say('The database refused this row. Reload the page and check the file again.');
  }
}
