import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { rolledBack, value } from './db.ts';

const sql = (name: string) => readFile(new URL(name, import.meta.url), 'utf8');
const counts = `select array[(select count(*) from public.products),
  (select count(*) from public.images), (select count(*) from public.product_images)]::int[]`;

test('500 products fit in 300 KB, and can be removed again', () =>
  rolledBack(async (db) => {
    const [products, images, links] = await value<number[]>(db, counts);
    await db.query(await sql('generated-products.sql'));
    expect(await value(db, counts)).toEqual([products + 500, images + 1500, links + 1500]);

    const kilobytes = gzipSync(await value<string>(db, 'select public.get_catalog()::text')).length / 1024;
    console.log(`Compressed catalog with 500 products: ${kilobytes.toFixed(0)} KB`);
    expect(kilobytes).toBeLessThanOrEqual(300);

    await db.query(await sql('remove-generated-products.sql'));
    expect(await value(db, counts)).toEqual([products, images, links]);
  }));
