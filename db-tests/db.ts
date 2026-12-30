// Shared helpers for database tests. They only ever use the local database.
import pg from 'pg';

const connectionString =
  process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

if (new URL(connectionString).hostname !== '127.0.0.1') {
  throw new Error('Database tests may only run against 127.0.0.1');
}

export type Db = pg.Client;

export const ADMIN = '00000000-0000-4000-8000-000000000001';
export const NOT_ADMIN = '00000000-0000-4000-8000-000000000002';

export async function connect(): Promise<Db> {
  const db = new pg.Client({ connectionString });
  await db.connect();
  return db;
}

/** Runs a test in a transaction and always undoes it. */
export async function rolledBack(test: (db: Db) => Promise<void>): Promise<void> {
  const db = await connect();
  try {
    await db.query('begin');
    await addUsers(db);
    await test(db);
  } finally {
    await db.query('rollback').catch(() => {});
    await db.end();
  }
}

export async function addUsers(db: Db): Promise<void> {
  await db.query(
    `insert into auth.users (id, email) values ($1, 'admin@example.test'), ($2, 'other@example.test')`,
    [ADMIN, NOT_ADMIN],
  );
  await db.query('insert into public.admin_users (user_id) values ($1)', [ADMIN]);
}

export type Caller = 'visitor' | 'not an admin' | 'admin without second step' | 'admin';

/** Runs a query the way the API would for this caller, then returns to the test's own role. */
export async function as<T>(db: Db, caller: Caller, run: () => Promise<T>): Promise<T> {
  const role = caller === 'visitor' ? 'anon' : 'authenticated';
  const claims =
    caller === 'visitor'
      ? { role }
      : {
          sub: caller === 'not an admin' ? NOT_ADMIN : ADMIN,
          role,
          aal: caller === 'admin without second step' ? 'aal1' : 'aal2',
        };
  await db.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)]);
  await db.query(`set local role ${role}`);
  // After an SQL error only a rollback works; `refusal` does that and restores the role.
  const result = await run();
  await db.query('reset role');
  return result;
}

/** Runs something that must fail, undoes it, and returns the database error. */
export async function refusal(
  db: Db,
  run: () => Promise<unknown>,
): Promise<{ code?: string; message: string }> {
  await db.query('savepoint attempt');
  let error: unknown;
  try {
    await run();
  } catch (caught) {
    error = caught;
  }
  await db.query('rollback to savepoint attempt');
  if (!(error instanceof Error)) throw new Error('Expected the database to refuse this');
  return error;
}

/** Runs a query that returns a single value. */
export async function value<T>(db: Db, sql: string, params: unknown[] = []): Promise<T> {
  const { rows } = await db.query({ text: sql, values: params, rowMode: 'array' });
  if (rows.length !== 1) throw new Error(`Expected one row, got ${rows.length}`);
  return rows[0][0] as T;
}

export const revision = (db: Db) => value<string>(db, 'select revision from public.catalog_state');
