// Reads a CSV file into named cells. Rules are in section 5.3 of the plan.
import Papa from 'papaparse';

export type Issue = {
  level: 'error' | 'confirm' | 'warning';
  row: number | null; // as numbered in the spreadsheet: the header is row 1
  column: string | null;
  message: string;
};

export const templateColumns = [
  'product_code', 'category', 'name_en', 'name_ta', 'description_en', 'description_ta',
  'price', 'mrp', 'fabric', 'sizes', 'colours', 'care', 'images', 'available', 'active',
] as const;
export type Column = (typeof templateColumns)[number] | 'row_version';

export type CsvRow = { row: number; cells: Record<Column, string | null> };
export type CsvResult = { rows: CsvRow[]; issues: Issue[] };

const maxBytes = 2 * 1024 * 1024;
const maxRows = 1000;
const saveAsUtf8 =
  'In Excel, choose File > Save As and the type "CSV UTF-8 (Comma delimited)", then select that file.';

// A cell starting like a formula could run in Excel, so exports put a quote in front of it.
export const protectCell = (value: string) => (/^'*[=+\-@\t\r]/.test(value) ? `'${value}` : value);
export const restoreCell = (value: string) => (/^'+[=+\-@\t\r]/.test(value) ? value.slice(1) : value);

const cleanCell = (value: string | undefined): string | null =>
  restoreCell(value ?? '').replace(/\r\n?/g, '\n').trim().normalize('NFC') || null;

const error = (message: string, row: number | null = null, column: string | null = null): Issue =>
  ({ level: 'error', row, column, message });
const stop = (message: string, row: number | null = null): CsvResult =>
  ({ rows: [], issues: [error(message, row)] });

export function readCsv(bytes: Uint8Array): CsvResult {
  if (bytes.length > maxBytes) {
    return stop('The file is larger than 2 MB. Split it into smaller files and upload them one by one.');
  }
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return stop(`This file is not saved in the right format. ${saveAsUtf8}`);
  }
  if (text.includes('\0')) return stop(`This is not a CSV file. ${saveAsUtf8}`);

  // Blank rows are kept while reading, so that later row numbers stay right.
  const { data, errors } = Papa.parse<string[]>(text, { delimiter: ',', skipEmptyLines: false });
  if (errors.length > 0) {
    return stop(
      'A quotation mark (") is missing or in the wrong place near this row. Save the file again from Excel or Google Sheets.',
      (errors[0].row ?? 0) + 1,
    );
  }

  const headers = (data[0] ?? []).map((cell) => cell.trim().toLowerCase());
  const issues = checkHeaders(headers);
  if (issues.some((issue) => issue.level === 'error')) return { rows: [], issues };

  const rows: CsvRow[] = [];
  for (const [index, cells] of data.entries()) {
    if (index === 0 || cells.every((cell) => cell.trim() === '')) continue;
    const row = index + 1;
    if (cells.slice(headers.length).some((cell) => cell.trim() !== '')) {
      issues.push(error(
        'This row has more cells than there are columns. If a text contains a comma, save the file again from Excel or Google Sheets.',
        row,
      ));
      continue;
    }
    const cell = (column: Column) => cleanCell(cells[headers.indexOf(column)]);
    rows.push({
      row,
      cells: Object.fromEntries(
        [...templateColumns, 'row_version' as const].map((column) => [column, cell(column)]),
      ) as Record<Column, string | null>,
    });
  }
  if (rows.length === 0 && issues.length === 0) {
    issues.push(error('The file has no products. Add at least one row under the column names.'));
  }
  if (rows.length > maxRows) {
    return stop(`The file has ${rows.length} products; the limit is ${maxRows}. Split it into smaller files.`);
  }
  return { rows, issues };
}

function checkHeaders(headers: string[]): Issue[] {
  const issues: Issue[] = [];
  // A missing optional column would silently erase that detail on every product, so it is an error too.
  const missing = templateColumns.filter((column) => !headers.includes(column));
  if (missing.length > 0) {
    issues.push(error(
      `Missing columns: ${missing.join(', ')}. Copy the first row from the template; a column may be empty but must be there.`,
      1,
    ));
  }
  const known: readonly string[] = [...templateColumns, 'row_version'];
  for (const name of new Set(headers)) {
    if (name && headers.indexOf(name) !== headers.lastIndexOf(name)) {
      issues.push(error(`The column ${name} is there twice. Remove one of them.`, 1, name));
    } else if (name && !known.includes(name)) {
      issues.push({
        level: 'warning', row: 1, column: name,
        message: `The column ${name} is not used. Check its spelling, or ignore this if it is your own note.`,
      });
    }
  }
  return issues;
}
