// Reads PostgreSQL's own lists, so a future table or function left open is caught here.
import { expect, test } from 'vitest';
import { as, refusal, rolledBack, value, type Caller, type Db } from './db.ts';

const names = async (db: Db, sql: string, params: unknown[] = []) =>
  (await db.query<{ name: string }>(sql, params)).rows.map((row) => row.name);

const tablesWithoutRowSecurity = (db: Db) =>
  names(db, `
    select relname as name from pg_class
    where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity
    order by 1`);

const openTables = (db: Db, role: string) =>
  names(db, `
    select n.nspname || '.' || c.relname as name
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname in ('public', 'private') and c.relkind in ('r', 'p', 'v', 'm', 'f')
      and has_table_privilege($1, c.oid, 'select, insert, update, delete, truncate')
    order by 1`, [role]);

const openFunctions = (db: Db, role: string) =>
  names(db, `
    select n.nspname || '.' || p.proname as name
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private') and has_function_privilege($1, p.oid, 'execute')
    order by 1`, [role]);

test('every table has row level security', () =>
  rolledBack(async (db) => {
    expect(await tablesWithoutRowSecurity(db)).toEqual([]);
  }));

test('an unprotected table would be noticed', () =>
  rolledBack(async (db) => {
    await db.query('create table public.forgotten (id int); grant select on public.forgotten to anon');
    expect(await tablesWithoutRowSecurity(db)).toEqual(['forgotten']);
    expect(await openTables(db, 'anon')).toEqual(['public.forgotten']);
  }));

test('no table can be used through the API', () =>
  rolledBack(async (db) => {
    expect(await openTables(db, 'anon')).toEqual([]);
    expect(await openTables(db, 'authenticated')).toEqual([]);
  }));

test('visitors can run only the two public functions', () =>
  rolledBack(async (db) => {
    expect(await openFunctions(db, 'anon')).toEqual(['public.get_catalog', 'public.get_status']);
  }));

test('signed-in users can run only the public, admin and is_admin functions', () =>
  rolledBack(async (db) => {
    const open = await openFunctions(db, 'authenticated');
    expect(open.filter((name) => !name.startsWith('public.admin_'))).toEqual([
      'private.is_admin', 'public.get_catalog', 'public.get_status',
    ]);
  }));

test('functions with raised rights fix their search path', () =>
  rolledBack(async (db) => {
    const unsafe = await names(db, `
      select p.proname as name from pg_proc p
      where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace) and p.prosecdef
        and not coalesce(p.proconfig @> array['search_path=""'], false)`);
    expect(unsafe).toEqual([]);
  }));

const outsiders: Caller[] = ['visitor', 'not an admin', 'admin without second step'];

test.each(outsiders)('every admin function refuses: %s', (caller) =>
  rolledBack(async (db) => {
    const calls = await names(db, `
      select format('select public.%I(%s)', p.proname,
        (select string_agg('null::' || format_type(t, null), ', ' order by n)
         from unnest(p.proargtypes) with ordinality as a(t, n))) as name
      from pg_proc p
      where p.pronamespace = 'public'::regnamespace and p.proname like 'admin\\_%'`);
    for (const call of calls) {
      const error = await refusal(db, () => as(db, caller, () => db.query(call)));
      expect(error.code, `${call}: ${error.message}`).toBe('42501');
    }
  }));

test('only an admin who used the second step counts as admin', () =>
  rolledBack(async (db) => {
    const isAdmin = (caller: Caller) =>
      as(db, caller, () => value<boolean>(db, 'select private.is_admin()'));
    expect(await isAdmin('admin')).toBe(true);
    expect(await isAdmin('not an admin')).toBe(false);
    expect(await isAdmin('admin without second step')).toBe(false);
  }));

test('only admins can add photos, and only with a content name', () =>
  rolledBack(async (db) => {
    const add = (name: string) => () =>
      db.query(`insert into storage.objects (bucket_id, name) values ('photos', $1)`, [name]);
    const good = `${'a'.repeat(64)}-thumb.webp`;
    for (const caller of outsiders) {
      expect((await refusal(db, () => as(db, caller, add(good)))).code).toBe('42501');
    }
    expect((await refusal(db, () => as(db, 'admin', add('holiday.webp')))).code).toBe('42501');
    await as(db, 'admin', add(good));
  }));
