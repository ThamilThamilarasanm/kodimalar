// Everything that happens between choosing files and showing the preview. Changes nothing on the server.
import {
  getCategories, listProducts, previewImport, type ImportPhoto, type Preview,
} from '../supabase.ts';
import { readCsv, type Issue } from './csv.ts';
import { describeIssue } from './describe.ts';
import { choosePhotos, preparePhoto, type PreparedPhoto } from './photos.ts';
import { checkRows, type Category, type ImportRow } from './rowSchema.ts';

export type Plan = {
  id: string; // made once per preview; stops a retry from publishing twice
  csvName: string;
  rows: ImportRow[];
  photos: PreparedPhoto[];
  preview: Preview;
  categories: Category[];
};

export const photoFacts = (photos: PreparedPhoto[]): ImportPhoto[] =>
  photos.map(({ file_name, hash, width, height }) => ({ file_name, hash, width, height }));

/** Without a plan, at least one issue is an error. */
export async function checkFiles(
  csv: File, photoFiles: File[], progress: (text: string) => void,
): Promise<{ issues: Issue[]; plan?: Plan }> {
  progress('Checking the file…');
  const { rows: csvRows, issues } = readCsv(new Uint8Array(await csv.arrayBuffer()));
  const failed = () => issues.some((issue) => issue.level === 'error');
  if (failed()) return { issues };

  const [categories, products] = await Promise.all([getCategories(), listProducts()]);
  const mentioned = new Set(csvRows.flatMap(({ cells }) =>
    (cells.images ?? '').split('|').map((name) => name.trim().toLowerCase())));
  const { chosen, issues: photoIssues } = choosePhotos(photoFiles, mentioned);
  const known = new Set([
    ...products.flatMap((product) => product.images),
    ...photoFiles.map((file) => file.name.toLowerCase()),
  ]);
  const checked = checkRows(csvRows, categories, known);
  issues.push(...photoIssues, ...checked.issues);
  if (failed()) return { issues };

  const photos: PreparedPhoto[] = [];
  for (const file of chosen.values()) {
    progress(`Preparing photo ${photos.length + 1} of ${chosen.size}…`);
    try {
      photos.push(await preparePhoto(file));
    } catch (error) {
      issues.push({ level: 'error', row: null, column: 'images', message: (error as Error).message });
    }
  }
  if (failed()) return { issues };

  progress('Comparing with the catalog…');
  const preview = await previewImport(checked.rows, photoFacts(photos));
  const rowOf = new Map(checked.rows.map((row, i) => [row.code, csvRows[i].row]));
  issues.push(...preview.issues.map((issue) => describeIssue(issue, rowOf, categories)));
  if (failed()) return { issues };
  return {
    issues,
    plan: { id: crypto.randomUUID(), csvName: csv.name, rows: checked.rows, photos, preview, categories },
  };
}
